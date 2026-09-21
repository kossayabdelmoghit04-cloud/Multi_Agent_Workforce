<?php

namespace App\Notifications;

use App\Models\OrganizationInvitation;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class OrganizationInvitationNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly OrganizationInvitation $invitation,
        private readonly string $token,
    ) {}

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $url = rtrim((string) config('app.frontend_url'), '/')
            .'/invitations/'.rawurlencode($this->token);

        return (new MailMessage)
            ->subject("Invitation to join {$this->invitation->organization->name}")
            ->greeting('You have been invited')
            ->line("You have been invited to join {$this->invitation->organization->name} as {$this->invitation->role->value}.")
            ->line("This invitation expires on {$this->invitation->expires_at->toDayDateTimeString()}.")
            ->action('Review invitation', $url)
            ->line('If you were not expecting this invitation, you can ignore this email.');
    }
}
