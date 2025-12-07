"""Macros for creating Python library targets with associated import tests."""

load("@aspect_rules_py//py:defs.bzl", "py_binary", "py_library", "py_test")

def import_test(name, srcs, imports = None):
    test_name = name + ".import_test"
    genrule_name = test_name + ".generate"
    genrule_output = test_name + ".py"
    if imports == None:
        imports = ["."]

    native.genrule(
        name = genrule_name,
        srcs = srcs,
        outs = [genrule_output],
        cmd = """
(
echo 'import sys'
echo 'import os'
echo 'import importlib'
echo 'failed = False'
echo 'os.environ["BAZEL_IMPORT_CHECK"]="1"'
for f in $(SRCS); do
    module=$${f%.py}
    module=$${module//\\//.}
    module=$${module#./}
    module=$${module#.}
    if [ "$$module" = "__init__" ]; then
        module=""
    elif [[ $$module == *.__init__ ]]; then
        module=$${module%.__init__}
    fi
    if [ -z "$$module" ]; then
        module="."
    fi
    echo "try:"
    echo "    importlib.import_module('$$module')"
    echo "except Exception as e:"
    echo "    print('Failed to import $$module:', e)"
    echo "    failed = True"
done
echo 'if failed:'
echo '    sys.exit(1)'
) > "$@"
""",
    )

    python_test(
        name = test_name,
        srcs = [genrule_output],
        main = genrule_output,
        deps = [":" + name],
        size = "small",
        tags = ["lint"],
        visibility = ["//visibility:private"],
        imports = imports,
    )

def python_binary(**kwargs):
    py_binary(**kwargs)
    import_test(kwargs["name"], kwargs["srcs"], kwargs.get("imports", None))

def python_test(docker = None, **kwargs):
    if "size" not in kwargs:
        kwargs["size"] = "small"

    use_pytest = "main" not in kwargs

    if use_pytest:
        pytest_dep = "@pip//pytest"
        if "deps" in kwargs and pytest_dep not in kwargs["deps"]:
            kwargs["deps"] = kwargs["deps"] + [pytest_dep]

        if "args" not in kwargs:
            kwargs["args"] = []
        kwargs["args"].append("--import-mode=importlib")

        kwargs["pytest_main"] = True

    if docker == None:
        docker = "tests/api" in native.package_name()

    if docker:
        if "tags" not in kwargs:
            kwargs["tags"] = []
        if "no-sandbox" not in kwargs["tags"]:
            kwargs["tags"].append("no-sandbox")
        if "docker" not in kwargs["tags"]:
            kwargs["tags"].append("docker")

    py_test(**kwargs)

def python_library(**kwargs):
    collect_srcs = kwargs.pop("collect_srcs", False)
    name = kwargs["name"]
    srcs = kwargs["srcs"]
    visibility = kwargs["visibility"]
    deps = kwargs.get("deps", [])
    imports = kwargs.get("imports", None)

    py_library(**kwargs)
    import_test(name, srcs, imports)

    if collect_srcs:
        native.filegroup(
            name = name + ".srcs",
            visibility = visibility,
            srcs = srcs + [str(native.package_relative_label(dep)) + ".srcs" for dep in deps if dep.startswith("//")],
        )
