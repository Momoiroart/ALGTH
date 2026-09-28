/* trace.h - generic step tracer for POSN "find the output" programs.
   Each traced step is ONE stderr line:   S <line> <kind> <hl-hex> [<name>=<t>:<value> ...] [cond=<0|1>]
   Program output goes to stdout unchanged AND is echoed as:   O <line> <hl-hex> <text-hex>
   so the builder can (1) require stdout of this twin == stdout of the clean exam program, byte for byte,
   and (2) place each printed piece at the exact step that printed it.
   <line> is the line number in the exam code AS PRINTED (display lines), <hl> is the exact
   substring of that display line to highlight (the builder asserts it exists). */
#include <stdio.h>
#include <stdarg.h>
static void tr_hex(const char *s) { if (!*s) { fputc('-', stderr); return; } for (; *s; s++) fprintf(stderr, "%02x", (unsigned char)*s); }
static void tr_step(int line, const char *kind, const char *hl) { fprintf(stderr, "S %d %s ", line, kind); tr_hex(hl); }
static void tr_i(const char *name, long v) { fprintf(stderr, " %s=i:%ld", name, v); }       /* int write */
static void tr_c(const char *name, int v) { fprintf(stderr, " %s=c:%d", name, (int)(unsigned char)v); } /* char write */
static void tr_u(const char *name) { fprintf(stderr, " %s=u:", name); }                      /* declared, no value yet */
static void tr_end(void) { fputc('\n', stderr); }
static int tr_cond(int line, const char *hl, int v) { tr_step(line, "cond", hl); fprintf(stderr, " cond=%d", v ? 1 : 0); tr_end(); return v; }
static void tr_out(int line, const char *hl, const char *fmt, ...) {
  char buf[4096]; va_list ap; va_start(ap, fmt); vsnprintf(buf, sizeof buf, fmt, ap); va_end(ap);
  fputs(buf, stdout);
  fprintf(stderr, "O %d ", line); tr_hex(hl); fputc(' ', stderr); tr_hex(buf); tr_end();
}
