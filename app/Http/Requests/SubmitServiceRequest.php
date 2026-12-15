<?php

namespace App\Http\Requests;

use App\Models\Service;
use App\Support\ApplyFormPresenter;
use App\Support\CatalogOptions;
use App\Workflow\CardValueRules;
use App\Workflow\ComponentRules;
use App\Workflow\Definition;
use App\Workflow\ItemOffer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Validator;

/**
 * Validasi pengajuan OPD: bentuk data, item harus milik tahap layanan ini dan isian wajibnya terisi,
 * serta isian kartu pengajuan fase pertama (kartu layanan dan kartu paket) sesuai jenisnya (aturan di CardValueRules).
 */
class SubmitServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        $service = $this->route('service');

        return $service instanceof Service && $service->is_active && $service->active_version_id;
    }

    public function rules(): array
    {
        return [
            'title' => 'required|string|max:200',
            'items' => 'array',
            'items.*.package_item_id' => 'required|exists:package_items,id',
            'items.*.stage_key' => 'required|string',
            'items.*.data' => 'array',
            'cards' => 'array',
            'files' => 'array',
            'files.*.*' => 'file|max:'.config('portal.max_upload_kb'),
        ];
    }

    public function after(): array
    {
        return [fn (Validator $v) => $v->errors()->any() || $this->checkContent($v)];
    }

    private function checkContent(Validator $v): void
    {
        $def = Definition::of($this->route('service')->activeVersion);
        $first = $def->phases()[0];
        foreach ($this->input('items', []) as $i => $it) {
            $item = ItemOffer::find($def, $first, (int) $it['package_item_id'], (string) $it['stage_key']);
            if (! $item) {
                $v->errors()->add("items.{$i}", 'Item tidak ditawarkan di layanan ini.');

                continue;
            }
            foreach ($item->fields ?? [] as $f) {
                $val = $it['data'][$f['key']] ?? null;
                if (! empty($f['required']) && blank($val)) {
                    $v->errors()->add("items.{$i}.{$f['key']}", "{$f['label']} wajib diisi.");
                } elseif ($f['type'] === 'catalog' && filled($val)
                    && ! CatalogOptions::allows($item->catalog_source ?: CatalogOptions::DEFAULT, (int) $val, $this->user()?->opd)) {
                    $v->errors()->add("items.{$i}.{$f['key']}", "Pilihan {$f['label']} tidak ada di daftar.");
                }
            }
        }
        self::checkCards($v, ApplyFormPresenter::submissionCards($def, $first), $this->input('cards', []), fn ($id, $key) => $this->file("files.{$id}.{$key}"));
    }

    /**
     * Periksa isian kartu pengajuan (dipakai juga kartu pembuka fase). $file(id, kunci) mengembalikan berkas unggahan atau null.
     */
    public static function checkCards(Validator $v, array $cards, array $input, callable $file, string $prefix = 'cards'): void
    {
        foreach ($cards as $c) {
            foreach ($c['components'] as $comp) {
                if (ComponentRules::isDisplay($comp) || ! CardValueRules::visible($comp, $c['components'], $input[$c['id']] ?? [])) {
                    continue;
                }
                $key = "{$prefix}.{$c['id']}.{$comp['key']}";
                if ($comp['type'] === 'upload') {
                    $f = $file($c['id'], $comp['key']);
                    if (! empty($comp['required']) && ! $f) {
                        $v->errors()->add($key, "{$comp['label']} wajib diunggah.");
                    } elseif ($f instanceof UploadedFile && ($msg = CardValueRules::fileError($comp, $f))) {
                        $v->errors()->add($key, $msg);
                    }

                    continue;
                }
                $value = CardValueRules::normalize($comp, $input[$c['id']][$comp['key']] ?? null);
                if ($msg = CardValueRules::error($comp, $value)) {
                    $v->errors()->add($key, $msg);
                }
            }
        }
    }
}
