<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ProductSeeder extends Seeder
{
    // TODO: example packages matching the landing page placeholders; replace prices before launch.
    public function run(): void
    {
        foreach ([
            ['name' => 'Paket 10 Try-out', 'description' => '10 try-out SKD lengkap, berlaku 30 hari', 'price' => 29000, 'attempts' => 10, 'valid_days' => 30, 'sort' => 1],
            ['name' => 'Paket 60 Try-out', 'description' => '60 try-out SKD lengkap, berlaku 12 bulan', 'price' => 149000, 'attempts' => 60, 'valid_days' => 365, 'sort' => 2],
        ] as $p) {
            DB::table('products')->updateOrInsert(['name' => $p['name']], [...$p, 'created_at' => now(), 'updated_at' => now()]);
        }
    }
}
