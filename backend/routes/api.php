<?php

use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\LogoutController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\OrganizationController;
use App\Http\Controllers\OrganizationInvitationController;
use App\Http\Controllers\OrganizationMemberController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'service' => 'multi-agent-workforce-api',
    ]);
});

Route::prefix('auth')->group(function () {
    Route::post('/register', RegisterController::class);
    Route::post('/login', LoginController::class)->middleware('throttle:login');
    Route::post('/forgot-password', [PasswordResetController::class, 'forgot'])
        ->middleware('throttle:password-reset');
    Route::post('/reset-password', [PasswordResetController::class, 'reset'])
        ->middleware('throttle:password-reset');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', LogoutController::class);
        Route::get('/me', fn (Request $request) => response()->json(
            $request->user()->only(['id', 'name', 'email'])
        ));
    });
});

Route::get('/dashboard', fn () => response()->json([
    'message' => 'Authenticated access granted',
]))->middleware('auth:sanctum');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/organizations', [OrganizationController::class, 'index']);
    Route::post('/organizations', [OrganizationController::class, 'store']);
    Route::get('/organizations/{organization}', [OrganizationController::class, 'show']);
    Route::patch('/organizations/{organization}', [OrganizationController::class, 'update']);
    Route::get('/organizations/{organization}/members', [OrganizationMemberController::class, 'index']);
    Route::post('/organizations/{organization}/members', [OrganizationMemberController::class, 'store']);
    Route::patch('/organizations/{organization}/members/{user}/role', [OrganizationMemberController::class, 'updateRole']);
    Route::delete('/organizations/{organization}/members/{user}', [OrganizationMemberController::class, 'destroy']);
    Route::get('/organizations/{organization}/invitations', [OrganizationInvitationController::class, 'index']);
    Route::post('/organizations/{organization}/invitations', [OrganizationInvitationController::class, 'store']);
    Route::delete('/organizations/{organization}/invitations/{invitation}', [OrganizationInvitationController::class, 'destroy']);

    Route::get('/invitations', [OrganizationInvitationController::class, 'received']);
    Route::get('/invitations/{identifier}', [OrganizationInvitationController::class, 'show'])
        ->middleware('throttle:invitation-actions');
    Route::post('/invitations/{identifier}/accept', [OrganizationInvitationController::class, 'accept'])
        ->middleware('throttle:invitation-actions');
    Route::post('/invitations/{identifier}/decline', [OrganizationInvitationController::class, 'decline'])
        ->middleware('throttle:invitation-actions');
});
