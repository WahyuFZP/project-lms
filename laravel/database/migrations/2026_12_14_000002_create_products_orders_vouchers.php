<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A package = N try-out attempts valid for D days (PRD 3.2: quota + active period).
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('description')->nullable();
            $table->unsignedInteger('price'); // whole rupiah
            $table->unsignedInteger('attempts');
            $table->unsignedInteger('valid_days');
            $table->boolean('active')->default(true);
            $table->unsignedSmallInteger('sort')->default(0);
            $table->timestamps();
        });

        Schema::create('vouchers', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->unsignedTinyInteger('percent_off');
            $table->unsignedInteger('max_uses')->nullable();
            $table->unsignedInteger('used')->default(0);
            $table->timestampTz('expires_at')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        // Product fields are copied so an invoice never changes when the product is edited later.
        Schema::create('orders', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('number')->unique();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained();
            $table->string('product_name');
            $table->unsignedInteger('attempts');
            $table->unsignedInteger('valid_days');
            $table->unsignedInteger('price');
            $table->foreignId('voucher_id')->nullable()->constrained();
            $table->unsignedInteger('discount')->default(0);
            $table->unsignedInteger('total');
            $table->string('status')->default('pending'); // pending, paid, cancelled
            $table->timestampTz('paid_at')->nullable();
            $table->foreignId('confirmed_by')->nullable()->constrained('users');
            $table->timestamps();
            $table->index(['user_id', 'created_at']);
            $table->index(['status', 'created_at']);
        });

        // One entitlement per paid order: a repeated confirmation (or a webhook replay later) can't add quota twice.
        Schema::table('entitlements', function (Blueprint $table) {
            $table->foreignUlid('order_id')->nullable()->unique()->constrained();
        });
    }

    public function down(): void
    {
        Schema::table('entitlements', fn (Blueprint $table) => $table->dropConstrainedForeignId('order_id'));
        Schema::dropIfExists('orders');
        Schema::dropIfExists('vouchers');
        Schema::dropIfExists('products');
    }
};
