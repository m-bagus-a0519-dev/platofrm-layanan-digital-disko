<?php

use App\Http\Controllers\Admin\BrandingController;
use App\Http\Controllers\AnnouncementController;
use App\Http\Controllers\Admin\SystemController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CardController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FeaturedServiceController;
use App\Http\Controllers\FileController;
use App\Http\Controllers\InquiryController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PackageController;
use App\Http\Controllers\RequestController;
use App\Http\Controllers\ResultController;
use App\Http\Controllers\ServiceBuilderController;
use App\Http\Controllers\StageController;
use App\Http\Controllers\StagePartController;
use App\Http\Controllers\TeamController;
use Illuminate\Support\Facades\Route;

// Logo portal & halaman depan publik (tamu melihat katalog, pengguna masuk diarahkan ke /beranda).
Route::get('/', [AuthController::class, 'home']);
Route::get('/branding/logo', [BrandingController::class, 'logo']);
Route::get('/branding/icon/{variant}', [BrandingController::class, 'pwaIcon']);
Route::get('/manifest.webmanifest', [BrandingController::class, 'manifest']);

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'show'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/login/demo', [AuthController::class, 'demo']);
});
// Pengalih akun demo dari menu akun (U-6): boleh saat sudah masuk; tetap 404 bila login demo mati.
Route::middleware('auth')->post('/ganti-akun-demo', [AuthController::class, 'demo']);

Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/beranda', DashboardController::class);

    // Permohonan (semua peran, isi disaring sesuai hak)
    Route::get('/permohonan', [RequestController::class, 'index']);
    Route::get('/permohonan/{serviceRequest}', [RequestController::class, 'show']);
    Route::post('/permohonan/{serviceRequest}/batalkan', [RequestController::class, 'cancel']);
    Route::get('/permohonan/{serviceRequest}/ekspor', [RequestController::class, 'export'])->middleware('throttle:20,1');
    Route::post('/permohonan/{serviceRequest}/pertanyaan', [InquiryController::class, 'store']);
    Route::post('/pertanyaan/{inquiry}/jawab', [InquiryController::class, 'answer']);
    Route::post('/kartu/{card}/tutup', [CardController::class, 'close']); // hak dicek di controller (tim tahap atau superadmin)

    // OPD
    Route::middleware('role:opd')->group(function () {
        Route::get('/layanan', [RequestController::class, 'catalog']);
        Route::get('/layanan/{service:code}/ajukan', [RequestController::class, 'apply']);
        Route::post('/layanan/{service:code}/ajukan', [RequestController::class, 'submit']);
        Route::post('/kartu/{card}/respons', [CardController::class, 'respond']);
    });

    // Tindakan tim atas tahap. Rute bagian/penunjukan/draf harus di atas rute umum {action}.
    Route::post('/tahap/{stage}/tunjuk', [StagePartController::class, 'designate']);
    Route::post('/tahap/{stage}/draf', [StagePartController::class, 'draft']);
    Route::post('/tahap/{stage}/bagian/{part}/selesai', [StagePartController::class, 'complete']);
    Route::post('/tahap/{stage}/bagian/{part}/lewati', [StagePartController::class, 'skip']);
    Route::post('/tahap/{stage}/lewati', [StagePartController::class, 'skipStage']);
    Route::post('/tahap/{stage}/{action}', [StageController::class, 'act'])
        ->whereIn('action', ['verify', 'return', 'reject', 'accept', 'show-card', 'message', 'complete', 'send-back', 'resolve-review', 'dismiss-notice', 'consolidate', 'reassign']);
    Route::post('/item/{item}/keputusan', [StageController::class, 'decideItem']);

    // Berkas (selalu lewat pemeriksaan hak)
    Route::get('/lampiran/{attachment}', [FileController::class, 'attachment']);
    Route::get('/hasil/{result}', [FileController::class, 'result']);
    Route::get('/keluaran/{output}', [FileController::class, 'output']);
    Route::post('/hasil/{result}/terbitkan-ulang', [ResultController::class, 'reissue']);
    Route::post('/permohonan/{serviceRequest}/tidak-dilanjutkan', [ResultController::class, 'closeWait']);
    Route::get('/template/{template}', [FileController::class, 'template']);

    // Pemberitahuan kegiatan atas inisiatif dinas (bukan permohonan)
    Route::get('/pemberitahuan', [AnnouncementController::class, 'index']);
    Route::post('/pemberitahuan', [AnnouncementController::class, 'store']);
    Route::get('/pemberitahuan/{announcement}', [AnnouncementController::class, 'show']);
    Route::post('/pemberitahuan/{announcement}/terima', [AnnouncementController::class, 'acknowledge']);
    Route::post('/pemberitahuan/{announcement}/batalkan', [AnnouncementController::class, 'cancel']);

    Route::get('/notifikasi', [NotificationController::class, 'index']);
    Route::get('/notifikasi/{id}', [NotificationController::class, 'open']);
    Route::post('/notifikasi/baca-semua', [NotificationController::class, 'readAll']);

    // Katalog tim
    Route::middleware('role:admin_web,pimpinan,pegawai')->get('/tim', [TeamController::class, 'index']);
    Route::middleware('role:admin_web')->group(function () {
        Route::post('/tim', [TeamController::class, 'store']);
        Route::put('/tim/{team}', [TeamController::class, 'update']);
    });
    // Pengelola paket ditunjuk koordinator tim (atau admin website/superadmin); hak dicek di controller.
    Route::middleware('role:admin_web,pegawai')->put('/tim/{team}/pengelola-paket', [TeamController::class, 'packageManagers']);
    Route::middleware('role:admin_web,pimpinan,pegawai')->group(function () {
        Route::get('/paket', [PackageController::class, 'index']);
        Route::post('/paket', [PackageController::class, 'store']);
        Route::get('/paket/{package}', [PackageController::class, 'edit']);
        Route::put('/paket/{package}', [PackageController::class, 'update']);
        Route::post('/paket/{package}/template', [PackageController::class, 'storeTemplate']);
    });

    // Penyusun layanan dinas & pengaturan layanan unggulan
    Route::middleware('role:admin_web')->prefix('penyusun')->group(function () {
        Route::get('/unggulan', [FeaturedServiceController::class, 'index']);
        Route::put('/unggulan', [FeaturedServiceController::class, 'update']);
        Route::get('/', [ServiceBuilderController::class, 'index']);
        Route::post('/', [ServiceBuilderController::class, 'store']);
        Route::get('/{service}/versi/{version}', [ServiceBuilderController::class, 'edit']);
        Route::put('/{service}/versi/{version}', [ServiceBuilderController::class, 'update']);
        Route::post('/{service}/versi/{version}/periksa', [ServiceBuilderController::class, 'check']);
        Route::post('/{service}/versi/{version}/terbitkan', [ServiceBuilderController::class, 'publish']);
        Route::post('/{service}/versi/{version}/draf', [ServiceBuilderController::class, 'draft']);
        Route::get('/{service}/versi/{version}/ekspor', [ServiceBuilderController::class, 'export']);
        Route::post('/{service}/versi/{version}/impor', [ServiceBuilderController::class, 'import']);
        Route::post('/{service}/tampilkan', [ServiceBuilderController::class, 'toggle']);
    });

    // Administrasi sistem
    Route::middleware('role:admin_web')->group(function () {
        Route::get('/admin/pengguna', [UserController::class, 'index']);
        Route::post('/admin/pengguna', [UserController::class, 'store']);
        Route::put('/admin/pengguna/{user}', [UserController::class, 'update']);
    });
    Route::middleware('role:superadmin')->group(function () {
        Route::get('/admin/sakelar', [SystemController::class, 'switches']);
        Route::put('/admin/sakelar/{switch}', [SystemController::class, 'updateSwitch']);
        Route::get('/admin/audit', [SystemController::class, 'audit']);
        Route::get('/admin/identitas', [BrandingController::class, 'edit']);
        Route::post('/admin/identitas', [BrandingController::class, 'update']);
    });
});
