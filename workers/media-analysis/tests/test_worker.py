from media_analysis.__main__ import main


def test_worker_entrypoint_runs(capsys):
    main()

    assert "analysis is not implemented yet" in capsys.readouterr().out
