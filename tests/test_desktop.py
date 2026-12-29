"""Regression tests for the Windows launcher's fixed browser origin."""
import errno
import unittest
from unittest.mock import patch

from desktop import cottage


class LauncherTest(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch("builtins.print"))
        self.prompt = self.enterContext(patch("builtins.input", return_value="q"))
        self.sleep = self.enterContext(patch.object(cottage.time, "sleep"))
        self.browser = self.enterContext(patch.object(cottage.webbrowser, "open"))

    def test_reclaims_same_port_after_release(self):
        with cottage.CottageServer((cottage.HOST, 0), cottage.Cottage) as other:
            port = other.server_port
            self.sleep.side_effect = lambda _: other.server_close()
            with patch.object(cottage, "PORT", port), cottage.start_server() as server:
                self.assertEqual(server.server_address, (cottage.HOST, port))
            self.sleep.assert_called_once_with(cottage.RETRY_SECONDS)
            self.prompt.assert_not_called()

    def test_windows_conflict_never_opens_existing_service(self):
        for code in (10013, 10048):
            with self.subTest(code=code):
                error = OSError(errno.EACCES, "bind")
                error.winerror = code
                with patch.object(cottage, "CottageServer", side_effect=error) as bind:
                    cottage.main()
                    self.assertEqual(bind.call_count, 1 + cottage.WAIT_SECONDS // cottage.RETRY_SECONDS)
                    for call in bind.call_args_list:
                        self.assertEqual(call.args[0], ("127.0.0.1", 8766))
                self.browser.assert_not_called()

    def test_other_errors_are_reported_without_retry(self):
        with patch.object(cottage, "CottageServer", side_effect=OSError(errno.EINVAL, "bad address")):
            cottage.main()
        self.assertIn("bad address", self.prompt.call_args.args[0])
        self.sleep.assert_not_called()
        self.browser.assert_not_called()


if __name__ == "__main__":
    unittest.main()
