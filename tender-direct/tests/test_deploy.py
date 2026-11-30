import deploy


def test_php_lint_blocks_upload(tmp_path):
    bad = tmp_path / "bad.php"
    bad.write_text("<?php function x( { ")
    good = tmp_path / "good.php"
    good.write_text("<?php echo 1;")
    assert deploy.lint([str(bad)]) is False
    assert deploy.lint([str(good)]) is True


def test_remote_path_for_theme_file():
    assert deploy.remote_for("theme/inc/cpt.php") == "wp-content/themes/tenderdirect/inc/cpt.php"
    assert deploy.remote_for("plugin/readme.txt") == "wp-content/plugins/tenderdirect-sync/readme.txt"
    assert deploy.remote_for("theme/mu/td-hardening.php") == "wp-content/mu-plugins/td-hardening.php"


def test_upload_order_puts_functions_php_last():
    files = ["theme/functions.php", "theme/inc/new.php", "theme/style.css", "theme/header.php"]
    out = deploy.upload_order(files)
    assert out[-1] == "theme/functions.php"
    assert out.index("theme/inc/new.php") < out.index("theme/header.php")


def test_push_purges_cache_after_upload(monkeypatch):
    calls = []
    monkeypatch.setattr(deploy, "lint", lambda p: True)
    monkeypatch.setattr(deploy, "upload", lambda a, r: calls.append(("up", r)))
    monkeypatch.setattr(deploy, "purge_cache", lambda: calls.append(("purge",)))
    deploy.push(["theme/style.css"])
    assert calls[-1] == ("purge",) and calls[0][0] == "up"
