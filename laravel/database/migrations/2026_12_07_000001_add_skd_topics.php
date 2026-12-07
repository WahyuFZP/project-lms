<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// SKD 2024 kisi-kisi subtopics, so imported questions can be filed under their real topic.
return new class extends Migration
{
    private const TOPICS = [
        'TWK' => ['Nasionalisme', 'Integritas', 'Bela Negara', 'Pilar Negara', 'Bahasa Negara'],
        'TIU' => ['Verbal', 'Numerik', 'Figural'],
        'TKP' => ['Pelayanan Publik', 'Jejaring Kerja', 'Sosial Budaya', 'Teknologi Informasi dan Komunikasi',
            'Profesionalisme', 'Anti Radikalisme'],
    ];

    public function up(): void
    {
        foreach (self::TOPICS as $type => $names) {
            foreach ($names as $name) {
                DB::insert('INSERT INTO topics (type, name) SELECT ?, ? WHERE NOT EXISTS
                    (SELECT 1 FROM topics WHERE type = ? AND name = ?)', [$type, $name, $type, $name]);
            }
        }
    }

    public function down(): void
    {
        // Topics may already hold questions; leave them.
    }
};
