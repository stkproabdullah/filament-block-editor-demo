<?php

namespace App\Filament\Resources\Pages\Schemas;

use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;
use Stkpro\FilamentBlockEditor\Forms\Components\BlockEditor;

class PageForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('title')->label('Başlık')->required()->maxLength(255),
                BlockEditor::make('content')->label('İçerik'),
            ]);
    }
}
