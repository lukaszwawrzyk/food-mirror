"""Utility functions for working with tar files."""

load("@aspect_bazel_lib//lib:tar.bzl", "mtree_mutate", "mtree_spec")

def mtree(name, srcs, **kwargs):
    mtree_spec(
        name = name + ".base",
        srcs = srcs,
    )

    mtree_mutate(
        name = name,
        mtree = name + ".base",
        **kwargs
    )

def mtree_file(name, src, package_file):
    native.genrule(
        name = name + ".mtree_file",
        outs = [name],
        cmd = """echo {} "uid=0 gid=0 time=1672560000 mode=755 type=file content=$(location {})" > $@""".format(package_file, src),
        srcs = [src],
    )
