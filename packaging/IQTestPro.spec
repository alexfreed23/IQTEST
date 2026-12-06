# -*- mode: python ; coding: utf-8 -*-
# Збірка: py -3.13 packaging\build.py
import os

ROOT = os.path.abspath(os.path.join(SPECPATH, ".."))
a = Analysis(
    [os.path.join(ROOT, "main.py")],
    pathex=[ROOT],
    binaries=[],
    datas=[(os.path.join(ROOT, "assets"), "assets"), (os.path.join(ROOT, "iqtest.ico"), ".")],
    hiddenimports=["matplotlib.backends.backend_agg", "PIL._tkinter_finder"],
    excludes=["PySide6", "PyQt6", "PyQt5", "pandas", "scipy", "IPython", "pytest",
              "matplotlib.backends.backend_qtagg", "matplotlib.backends.backend_tkagg", "tornado"],
    noarchive=False,
)
pyz = PYZ(a.pure)
exe = EXE(
    pyz, a.scripts, [],
    exclude_binaries=True,
    name="IQTestPro",
    icon=os.path.join(ROOT, "iqtest.ico"),
    version=os.path.join(SPECPATH, "version_info.txt"),
    console=False,
    upx=False,
)
coll = COLLECT(exe, a.binaries, a.datas, name="IQTestPro", upx=False)
