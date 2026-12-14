<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Log;

/** H-1 email before a try-out akbar opens (PRD M11). Queued: one event can reach every participant. */
class EventReminder extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(private object $event) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        Log::info('event reminder mailed', ['event' => $this->event->id, 'user' => $notifiable->id]);
        $at = fn (string $t) => now()->parse($t)->setTimezone('Asia/Jakarta')->translatedFormat('l, j F Y H.i').' WIB';

        return (new MailMessage)
            ->subject("Besok: {$this->event->name}")
            ->greeting('Try-out akbar dibuka besok')
            ->line("{$this->event->name} dibuka {$at($this->event->opens_at)} dan ditutup {$at($this->event->closes_at)}.")
            ->line('Mulai kapan saja selama jadwal berlangsung. Waktu pengerjaan dihitung sejak kamu menekan Mulai.')
            ->action('Buka daftar try-out', route('dashboard'));
    }
}
