<?php

namespace App\Filament\Resources\Pages\Schemas;

use Filament\Infolists\Components\TextEntry;
use Filament\Infolists\Components\ViewEntry;
use Filament\Schemas\Schema;

class PageInfolist
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextEntry::make('title')->label('Başlık'),
                TextEntry::make('updated_at')->label('Son güncelleme')->dateTime('d.m.Y H:i'),
                // Backend ekibi için veri sözleşmesi: kaydedilen JSON aynen.
                ViewEntry::make('content')
                    ->label('Kaydedilen içerik (content sütunu, JSON)')
                    ->view('filament.infolists.content-json')
                    ->columnSpanFull(),
            ]);
    }
}
