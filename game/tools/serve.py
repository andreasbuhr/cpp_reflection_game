#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
"""Serves a folder for trying the game on this machine: python3 serve.py PORT FOLDER.

Like `python3 -m http.server`, but every answer tells the browser to ask again
before it uses a copy it has kept. Without that, Safari on a phone goes on
running the game's old files for hours after they were changed.
"""
import functools
import http.server
import sys


class AskAgain(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


if __name__ == '__main__':
    port, folder = int(sys.argv[1]), sys.argv[2]
    http.server.test(HandlerClass=functools.partial(AskAgain, directory=folder), ServerClass=http.server.ThreadingHTTPServer, port=port)
