<?php

use App\Http\Controllers\Admin\AnnouncementController;
use App\Http\Controllers\Admin\EventController as AdminEventController;
use App\Http\Controllers\Admin\ModuleController as AdminModuleController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Admin\QuestionController;
use App\Http\Controllers\ModuleController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PracticeController;
use App\Http\Controllers\RankingController;
use App\Http\Controllers\SavedQuestionController;
use App\Http\Controllers\TryoutController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// The landing page states the exam rules from the blueprint itself, so it can't drift from what the engine scores.
Route::get('/', function () {
    $b = DB::table('blueprints')->orderBy('id')->first(['duration_sec', 'sections', 'passing_grade']);

    return Inertia::render('welcome', ['blueprint' => $b ? [
        'minutes' => intdiv($b->duration_sec, 60),
        'sections' => json_decode($b->sections, true),
        'passingGrade' => json_decode($b->passing_grade, true),
    ] : null, 'whatsapp' => config('services.whatsapp.number')]);
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [TryoutController::class, 'index'])->name('dashboard');
    Route::post('tryouts/{package}/start', [TryoutController::class, 'start'])->whereNumber('package')->name('tryouts.start');
    Route::get('exam/{session}', [TryoutController::class, 'show'])->name('exam.show');
    Route::get('exam/{session}/result', [TryoutController::class, 'result'])->name('exam.result');
    Route::get('exam/{session}/review', [TryoutController::class, 'review'])->name('exam.review');
    Route::get('exam/{session}/ulang', [PracticeController::class, 'retry'])->name('exam.retry');
    Route::post('exam/{session}/ulang', [PracticeController::class, 'retryStore'])->name('exam.retry.store');
    Route::get('riwayat', [TryoutController::class, 'history'])->name('history.index');
    Route::get('rankings', [RankingController::class, 'index'])->name('rankings.index');
    Route::get('rankings/{event}', [RankingController::class, 'show'])->whereNumber('event')->name('rankings.show');

    Route::controller(PracticeController::class)->prefix('practice')->name('practice.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::get('topics/{topic}', 'show')->whereNumber('topic')->name('show');
        Route::post('topics/{topic}', 'store')->whereNumber('topic')->name('store');
        Route::get('{batch}', 'result')->whereUlid('batch')->name('result');
    });
    Route::controller(ModuleController::class)->prefix('materi')->name('modules.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::get('{module}', 'show')->whereNumber('module')->name('show');
        Route::post('{module}/selesai', 'complete')->whereNumber('module')->name('complete');
        Route::delete('{module}/selesai', 'undo')->whereNumber('module')->name('undo');
    });
    Route::controller(OrderController::class)->group(function () {
        Route::get('packages', 'packages')->name('packages');
        Route::post('orders', 'store')->middleware('throttle:10,1')->name('orders.store');
        Route::get('orders/{order}', 'show')->whereUlid('order')->name('orders.show');
        Route::post('orders/{order}/cancel', 'cancel')->whereUlid('order')->name('orders.cancel');
    });
    Route::controller(SavedQuestionController::class)->prefix('saved')->name('saved.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::post('{question}', 'store')->whereNumber('question')->name('store');
        Route::delete('{question}', 'destroy')->whereNumber('question')->name('destroy');
    });

    Route::middleware('can:admin')->prefix('admin')->name('admin.')->group(function () {
        Route::controller(AdminModuleController::class)->prefix('modules')->name('modules.')->group(function () {
            Route::get('/', 'index')->name('index');
            Route::get('create', 'create')->name('create');
            Route::post('/', 'store')->name('store');
            Route::get('{module}/edit', 'edit')->whereNumber('module')->name('edit');
            Route::put('{module}', 'update')->whereNumber('module')->name('update');
            Route::delete('{module}', 'destroy')->whereNumber('module')->name('destroy');
        });
        Route::controller(AdminUserController::class)->prefix('users')->name('users.')->group(function () {
            Route::get('/', 'index')->name('index');
            Route::put('{user}/role', 'role')->whereNumber('user')->name('role');
            Route::post('{user}/grant', 'grant')->whereNumber('user')->name('grant');
        });
        Route::controller(AdminEventController::class)->prefix('events')->name('events.')->group(function () {
            Route::get('/', 'index')->name('index');
            Route::post('/', 'store')->name('store');
            Route::delete('{event}', 'destroy')->whereNumber('event')->name('destroy');
        });
    });

    Route::middleware('can:admin')->prefix('admin')->name('admin.announcements.')->controller(AnnouncementController::class)->group(function () {
        Route::get('announcements', 'index')->name('index');
        Route::post('announcements', 'store')->name('store');
        Route::delete('announcements/{announcement}', 'destroy')->whereNumber('announcement')->name('destroy');
    });

    Route::middleware('can:admin')->prefix('admin')->name('admin.')->controller(AdminOrderController::class)->group(function () {
        Route::get('orders', 'index')->name('orders.index');
        Route::post('orders/{order}/confirm', 'confirm')->whereUlid('order')->name('orders.confirm');
        Route::post('orders/{order}/cancel', 'cancel')->whereUlid('order')->name('orders.cancel');
        Route::post('vouchers', 'storeVoucher')->name('vouchers.store');
        Route::post('vouchers/{voucher}/toggle', 'toggleVoucher')->whereNumber('voucher')->name('vouchers.toggle');
    });

    Route::middleware('can:admin')->prefix('admin')->name('admin.')->controller(QuestionController::class)->group(function () {
        Route::get('questions', 'index')->name('questions.index');
        Route::get('questions/create', 'create')->name('questions.create');
        Route::post('questions', 'store')->name('questions.store');
        Route::get('questions/import', 'importForm')->name('questions.import');
        Route::post('questions/import', 'upload')->name('questions.upload');
        Route::get('questions/{question}', 'edit')->whereNumber('question')->name('questions.edit');
        Route::put('questions/{question}', 'update')->whereNumber('question')->name('questions.update');
        Route::post('questions/{question}/submit', 'submit')->whereNumber('question')->name('questions.submit');
        Route::post('questions/{question}/approve', 'approve')->whereNumber('question')->name('questions.approve');
        Route::post('questions/{question}/reject', 'reject')->whereNumber('question')->name('questions.reject');
    });
});

require __DIR__.'/settings.php';
