<?php

namespace Stkpro\FilamentBlockEditor\Http\Middleware;

use Closure;
use Filament\Facades\Filament;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Paket route'ları yalnızca Filament paneline giriş yapmış kullanıcıya açık
 * (varsayılan panelin guard'ı).
 */
class EnsureFilamentAuthenticated
{
    public function handle(Request $request, Closure $next): Response
    {
        $panel = Filament::getDefaultPanel();

        if (! $panel->auth()->check()) {
            abort(401);
        }

        return $next($request);
    }
}
