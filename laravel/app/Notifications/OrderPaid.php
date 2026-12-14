<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Emailed invoice once an order is paid; the same invoice stays readable at /orders/{id}. */
class OrderPaid extends Notification
{
    public function __construct(private object $order) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $rp = fn (int $n) => 'Rp'.number_format($n, 0, ',', '.');

        return (new MailMessage)
            ->subject("Pembayaran diterima: {$this->order->number}")
            ->greeting('Pembayaran diterima')
            ->line("{$this->order->product_name}: {$this->order->attempts} try-out, berlaku {$this->order->valid_days} hari.")
            ->line('Harga: '.$rp($this->order->price))
            ->line('Diskon: '.$rp($this->order->discount))
            ->line('Total: '.$rp($this->order->total))
            ->action('Lihat invoice', route('orders.show', $this->order->id))
            ->line('Kuota sudah ditambahkan ke akunmu.');
    }
}
