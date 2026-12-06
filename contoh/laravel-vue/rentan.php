<?php

use Illuminate\Support\Facades\DB;

$email = $_GET['email'] ?? '';
$pengguna = DB::table('users')->whereRaw("email = '$email'")->get();
