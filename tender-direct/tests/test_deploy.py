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
