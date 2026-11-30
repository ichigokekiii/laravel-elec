<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    // asks for a link and returns the url the email would hold
    private function sendLink(User $user): string
    {
        Notification::fake();
        Sanctum::actingAs($user);

        $this->postJson('/api/email/verification-notification')
            ->assertOk()
            ->assertJsonPath('status', 'verification-link-sent');

        $url = null;
        Notification::assertSentTo($user, VerifyEmail::class, function ($notification) use ($user, &$url) {
            $url = $notification->toMail($user)->actionUrl;

            return true;
        });

        return $url;
    }

    // the react page calls the api path with the same query string
    private function apiUrl(string $frontendUrl): string
    {
        return url('/api').substr($frontendUrl, strlen(config('app.frontend_url')));
    }

    public function test_verification_link_points_at_the_react_app(): void
    {
        $user = User::factory()->unverified()->create();

        $url = $this->sendLink($user);

        $prefix = config('app.frontend_url').'/verify-email/'.$user->id.'/'.sha1($user->email).'?expires=';
        $this->assertStringStartsWith($prefix, $url);
        $this->assertStringContainsString('&signature=', $url);
    }

    public function test_email_can_be_verified(): void
    {
        $user = User::factory()->unverified()->create();
        $url = $this->sendLink($user);
        Event::fake();

        $this->getJson($this->apiUrl($url))->assertOk();

        Event::assertDispatched(Verified::class);
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
    }

    public function test_email_is_not_verified_with_a_tampered_link(): void
    {
        $user = User::factory()->unverified()->create();
        $url = $this->sendLink($user);
        $tampered = str_replace(sha1($user->email), sha1('wrong-email'), $url);

        $this->getJson($this->apiUrl($tampered))->assertForbidden();

        $this->assertFalse($user->fresh()->hasVerifiedEmail());
    }

    public function test_verified_user_gets_no_new_link(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/email/verification-notification')
            ->assertOk()
            ->assertJsonPath('status', 'already-verified');

        Notification::assertNothingSent();
    }
}
