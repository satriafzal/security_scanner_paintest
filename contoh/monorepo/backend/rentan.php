<?php

use Illuminate\Support\Facades\DB;

$nama = $_GET['nama'] ?? '';
$pengguna = DB::table('users')->whereRaw("nama = '$nama'")->get();
