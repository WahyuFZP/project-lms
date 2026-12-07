<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\XLSX\Writer;
use Tests\TestCase;

class QuestionBankTest extends TestCase
{
    use RefreshDatabase;

    private User $author;

    private User $reviewer;

    private int $twk;

    private int $tkp;

    protected function setUp(): void
    {
        parent::setUp();
        $this->author = User::factory()->admin()->create();
        $this->reviewer = User::factory()->admin()->create();
        $this->twk = DB::table('topics')->insertGetId(['type' => 'TWK', 'name' => 'Nasionalisme']);
        $this->tkp = DB::table('topics')->insertGetId(['type' => 'TKP', 'name' => 'Pelayanan Publik']);
    }

    private function payload(array $weights = [5, 0, 0, 0, 0], ?int $topic = null): array
    {
        return [
            'topic_id' => $topic ?? $this->twk,
            'body' => 'Sila pertama Pancasila adalah …',
            'explanation' => 'Lihat Pembukaan UUD 1945.',
            'options' => array_map(fn ($w, $i) => ['body' => "Opsi $i", 'weight' => $w], $weights, array_keys($weights)),
        ];
    }

    private function draft(): int
    {
        $this->actingAs($this->author)->post('/admin/questions', $this->payload());

        return DB::table('questions')->max('id');
    }

    public function test_participants_cannot_open_admin(): void
    {
        $this->actingAs(User::factory()->create())->get('/admin/questions')->assertForbidden();
        $this->actingAs(User::factory()->create())->post('/admin/questions', $this->payload())->assertForbidden();
    }

    public function test_admin_pages_render(): void
    {
        $id = $this->draft();
        $this->actingAs($this->author)->get('/admin/questions')->assertOk();
        $this->actingAs($this->author)->get('/admin/questions/create')->assertOk();
        $this->actingAs($this->author)->get("/admin/questions/$id")->assertOk();
        $this->actingAs($this->author)->get('/admin/questions/import')->assertOk();
    }

    public function test_store_creates_draft_with_options(): void
    {
        $id = $this->draft();

        $q = DB::table('questions')->find($id);
        $this->assertSame(['draft', 1, $this->author->id], [$q->status, $q->version, $q->created_by]);
        $this->assertSame(['A' => 5, 'B' => 0, 'C' => 0, 'D' => 0, 'E' => 0],
            DB::table('question_options')->where('question_id', $id)->orderBy('label')->pluck('weight', 'label')->all());
    }

    public function test_weights_are_validated_per_type(): void
    {
        $this->actingAs($this->author)->post('/admin/questions', $this->payload([5, 5, 0, 0, 0]))->assertSessionHasErrors('options');
        $this->actingAs($this->author)->post('/admin/questions', $this->payload([5, 4, 3, 2, 2], $this->tkp))->assertSessionHasErrors('options');
        $this->actingAs($this->author)->post('/admin/questions', $this->payload([3, 1, 5, 2, 4], $this->tkp))->assertSessionHasNoErrors();
        $this->assertSame(1, DB::table('questions')->count());
    }

    public function test_review_flow_needs_a_second_admin(): void
    {
        $id = $this->draft();
        $this->actingAs($this->author)->post("/admin/questions/$id/submit")->assertSessionHasNoErrors();

        $this->actingAs($this->author)->post("/admin/questions/$id/approve")->assertSessionHasErrors('review');
        $this->assertSame('review', DB::table('questions')->where('id', $id)->value('status'));

        $this->actingAs($this->reviewer)->post("/admin/questions/$id/reject")->assertSessionHasErrors('note');
        $this->actingAs($this->reviewer)->post("/admin/questions/$id/reject", ['note' => 'Kunci salah.']);
        $q = DB::table('questions')->find($id);
        $this->assertSame(['draft', 'Kunci salah.'], [$q->status, $q->review_note]);

        $this->actingAs($this->author)->post("/admin/questions/$id/submit");
        $this->actingAs($this->reviewer)->post("/admin/questions/$id/approve")->assertSessionHasNoErrors();
        $q = DB::table('questions')->find($id);
        $this->assertSame(['published', $this->reviewer->id, null], [$q->status, $q->reviewed_by, $q->review_note]);
    }

    public function test_question_in_review_cannot_be_edited(): void
    {
        $id = $this->draft();
        $this->actingAs($this->author)->post("/admin/questions/$id/submit");

        $this->actingAs($this->author)->put("/admin/questions/$id", $this->payload([0, 5, 0, 0, 0]))->assertSessionHasErrors('body');
        $this->assertSame(5, DB::table('question_options')->where(['question_id' => $id, 'label' => 'A'])->value('weight'));
    }

    public function test_editing_published_question_makes_new_version(): void
    {
        $id = $this->draft();
        DB::table('questions')->where('id', $id)->update(['status' => 'published']);

        $this->actingAs($this->reviewer)->put("/admin/questions/$id", $this->payload([0, 5, 0, 0, 0]))
            ->assertRedirect("/admin/questions/".($id + 1));

        $this->assertSame('published', DB::table('questions')->where('id', $id)->value('status'));
        $this->assertSame(5, DB::table('question_options')->where(['question_id' => $id, 'label' => 'A'])->value('weight'));
        $new = DB::table('questions')->find($id + 1);
        $this->assertSame(['draft', 2, $id], [$new->status, $new->version, $new->previous_id]);
    }

    private function xlsx(array $rows): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'soal').'.xlsx';
        $writer = new Writer;
        $writer->openToFile($path);
        $writer->addRow(Row::fromValues(['tipe', 'topik', 'soal', 'opsi_a', 'opsi_b', 'opsi_c', 'opsi_d', 'opsi_e',
            'kunci', 'bobot_a', 'bobot_b', 'bobot_c', 'bobot_d', 'bobot_e', 'pembahasan']));
        foreach ($rows as $r) {
            $writer->addRow(Row::fromValues($r));
        }
        $writer->close();

        return new UploadedFile($path, 'soal.xlsx', null, null, true);
    }

    public function test_import_creates_drafts(): void
    {
        $file = $this->xlsx([
            ['TWK', 'nasionalisme', 'Soal 1', 'a', 'b', 'c', 'd', 'e', 'C', '', '', '', '', '', 'Bahas 1'],
            ['TKP', 'Pelayanan Publik', 'Soal 2', 'a', 'b', 'c', 'd', 'e', '', 1, 2, 3, 4, 5, ''],
        ]);

        $this->actingAs($this->author)->post('/admin/questions/import', ['file' => $file])->assertSessionHasNoErrors();

        $this->assertSame(2, DB::table('questions')->where(['status' => 'draft', 'created_by' => $this->author->id])->count());
        $first = DB::table('questions')->orderBy('id')->first();
        $this->assertSame(5, DB::table('question_options')->where(['question_id' => $first->id, 'label' => 'C'])->value('weight'));
    }

    public function test_import_is_all_or_nothing(): void
    {
        $file = $this->xlsx([
            ['TWK', 'Nasionalisme', 'Soal 1', 'a', 'b', 'c', 'd', 'e', 'A', '', '', '', '', '', ''],
            ['TIU', 'Tidak Ada', 'Soal 2', 'a', 'b', 'c', 'd', 'e', 'A', '', '', '', '', '', ''],
            ['TKP', 'Pelayanan Publik', 'Soal 3', 'a', 'b', 'c', 'd', 'e', '', 1, 1, 3, 4, 5, ''],
        ]);

        $this->actingAs($this->author)->post('/admin/questions/import', ['file' => $file])
            ->assertSessionHasErrors(['rows.0', 'rows.1']);

        $this->assertSame(0, DB::table('questions')->count());
        $errors = session('errors')->getBag('default');
        $this->assertStringStartsWith('Baris 3:', $errors->first('rows.0'));
        $this->assertStringStartsWith('Baris 4:', $errors->first('rows.1'));
    }

    public function test_bundled_skd_package_imports_cleanly(): void
    {
        // database/soal holds the first 110 original questions; the topics come from the SKD topics migration.
        $file = new UploadedFile(database_path('soal/soal-skd-paket-1.xlsx'), 'paket-1.xlsx', null, null, true);

        $this->actingAs($this->author)->post('/admin/questions/import', ['file' => $file])->assertSessionHasNoErrors();

        $this->assertSame(110, DB::table('questions')->count());
    }
}
