<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

/** Notifikasi web (database). WhatsApp/email menyusul lewat sakelar. */
class PortalNotification extends Notification
{
    public function __construct(public string $title, public string $body, public ?string $url = null, public string $tone = 'info') {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return ['title' => $this->title, 'body' => $this->body, 'url' => $this->url, 'tone' => $this->tone];
    }
}
