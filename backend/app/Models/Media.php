<?php
namespace App\Models;

/** Một ảnh/video trong thư viện. URL công khai: /api/media/{file}. */
class Media extends Base
{
    protected $table = 'media';
    protected $casts = ['size' => 'integer'];
    protected $appends = ['url'];
    protected $hidden = ['tagRows'];

    public function tagRows() { return $this->hasMany(MediaTag::class); }
    public function uploader() { return $this->belongsTo(User::class, 'uploaded_by'); }

    public function getUrlAttribute(): string
    {
        return '/api/media/'.$this->file;
    }
}
