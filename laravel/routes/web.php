<?php

use App\Http\Controllers\RankingController;
use App\Http\Controllers\TryoutController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [TryoutController::class, 'index'])->name('dashboard');
    Route::post('tryouts/{package}/start', [TryoutController::class, 'start'])->whereNumber('package')->name('tryouts.start');
    Route::get('exam/{session}', [TryoutController::class, 'show'])->name('exam.show');
    Route::get('exam/{session}/result', [TryoutController::class, 'result'])->name('exam.result');
    Route::get('exam/{session}/review', [TryoutController::class, 'review'])->name('exam.review');
    Route::get('rankings', [RankingController::class, 'index'])->name('rankings.index');
    Route::get('rankings/{event}', [RankingController::class, 'show'])->whereNumber('event')->name('rankings.show');
});

require __DIR__.'/settings.php';
