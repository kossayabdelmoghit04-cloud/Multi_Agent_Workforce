<?php

namespace Tests\Feature;

use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class CorsTest extends TestCase
{
    public static function frontendOrigins(): array
    {
        return [
            'localhost' => ['http://localhost:5173'],
            'IPv4 loopback' => ['http://127.0.0.1:5173'],
        ];
    }

    #[DataProvider('frontendOrigins')]
    public function test_csrf_cookie_allows_supported_frontend_origins(string $origin): void
    {
        $this->withHeader('Origin', $origin)
            ->get('/sanctum/csrf-cookie')
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', $origin)
            ->assertHeader('Access-Control-Allow-Credentials', 'true');
    }

    #[DataProvider('frontendOrigins')]
    public function test_auth_preflight_allows_supported_frontend_origins(string $origin): void
    {
        $this->call('OPTIONS', '/api/auth/login', server: [
            'HTTP_ORIGIN' => $origin,
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'content-type,x-xsrf-token',
        ])
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', $origin)
            ->assertHeader('Access-Control-Allow-Credentials', 'true');
    }
}
