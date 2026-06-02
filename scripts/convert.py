#!/usr/bin/env python3
"""
TypeScript/Node.js から child_process 経由で呼び出すファイル変換スクリプト。
markitdown を使用して PPTX / ZIP などを Markdown に変換し stdout に出力する。

使い方:
    python scripts/convert.py <file_path>

終了コード:
    0 ... 変換成功（stdout に Markdown テキストを出力）
    1 ... 変換失敗（stderr にエラーを出力）
"""

import sys
import os


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: convert.py <file_path>", file=sys.stderr)
        sys.exit(1)

    file_path = sys.argv[1]

    if not os.path.exists(file_path):
        print(f"File not found: {file_path}", file=sys.stderr)
        sys.exit(1)

    try:
        from markitdown import MarkItDown
        converter = MarkItDown()
        result = converter.convert(file_path)
        text = result.text_content

        if not text or not text.strip():
            print(f"No text content extracted from: {file_path}", file=sys.stderr)
            sys.exit(1)

        print(text, end="")
        sys.exit(0)

    except ImportError:
        print("markitdown is not installed. Run: pip install markitdown", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"Conversion failed: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
