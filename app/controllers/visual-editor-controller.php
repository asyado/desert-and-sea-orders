<?php
declare(strict_types=1);
function showVisualEditor(bool $post): void
{
    if (!$post) {
        require_once ROOT . '/app/controllers/landing-controller.php';
        header("Content-Security-Policy: default-src 'self'; img-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
        showLanding(true); return;
    }
    try {
        $changes = json_decode(postText('changes'), true, 32, JSON_THROW_ON_ERROR);
        $revisions = json_decode(postText('revisions'), true, 32, JSON_THROW_ON_ERROR);
        $allowed = require ROOT . '/config/visual-fields.php';
        if (!is_array($changes) || !is_array($revisions) || !$changes || count($changes)>count($allowed)) throw new InvalidArgumentException();
        foreach ($changes as $key => &$text) {
            if (!in_array($key,$allowed,true) || !is_string($text) || !isset($revisions[$key]) || !is_int($revisions[$key])) throw new InvalidArgumentException();
            $text = trim(str_replace(["\r\n","\r"],"\n",$text));
            if ($text === '' || mb_strlen($text)>3000) throw new InvalidArgumentException();
        }
        unset($text);
        saveSettings($changes,$revisions);
        $all = array_fill_keys($allowed,true);
        sendAdminOrderResult(200,['success'=>true,'data'=>['revisions'=>getSettingRevisions($all)]]);
    } catch (DomainException $error) {
        sendAdminOrderResult(409,['success'=>false,'errors'=>['editor'=>$error->getMessage()]]);
    } catch (JsonException|InvalidArgumentException $error) {
        sendAdminOrderResult(422,['success'=>false,'errors'=>['editor'=>'Проверьте текст: разрешены только отмеченные области, от 1 до 3000 символов.']]);
    }
}
