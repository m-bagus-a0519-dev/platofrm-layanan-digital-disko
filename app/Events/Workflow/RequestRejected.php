<?php

namespace App\Events\Workflow;

use App\Models\ServiceRequest;
use Illuminate\Foundation\Events\Dispatchable;

/** Permohonan ditolak Tim Verifikasi. */
class RequestRejected
{
    use Dispatchable;

    public function __construct(public ServiceRequest $request, public string $reason) {}
}
