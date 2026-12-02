<?php
if(PHP_SAPI!=='cli')exit;
$root=dirname(__DIR__);$files=[$root.'/index.php'];
foreach(['app','config','templates','bin'] as $directory)foreach(new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root.'/'.$directory,FilesystemIterator::SKIP_DOTS)) as $file)if(in_array($file->getExtension(),['php','tpl'],true))$files[]=$file->getPathname();
foreach($files as $file){$output=[];exec(escapeshellarg(PHP_BINARY).' -l '.escapeshellarg($file),$output,$code);if($code)throw new RuntimeException(implode("\n",$output));}
echo 'PHP lint: '.count($files)." files passed\n";
