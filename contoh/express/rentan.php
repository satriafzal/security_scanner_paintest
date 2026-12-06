<?php
// File contoh untuk memastikan rule Laravel tidak dijalankan pada proyek Express
$hasil = DB::table('users')->whereRaw("id = $id")->get();
