# generate_sprites.py - Procedural pixel art sprite generator.
#
# Writes PNG files to src/assets/ for all pet states and hat overlays.
# Sprites are 32x32px pixel art images encoded as raw PNG without external
# dependencies (pure stdlib struct/zlib). (ref: DL-002)
#
# Run once to regenerate assets:
#   python3 src/assets/generate_sprites.py
#
# To add a new pet, implement a draw_<pet>() function and add it to main().
# To add a new hat, add a draw_hat_<name>() function and add it to main().
import struct
import zlib
import os

S = 32  # sprite size

# ---------------------------------------------------------------------------
# PNG encoder
# ---------------------------------------------------------------------------

def make_png(pixels, size):
    """Encode a list of RGBA tuples as a PNG file and return bytes."""
    def chunk(tag, data):
        c = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", c)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    raw = b""
    for y in range(size):
        raw += b"\x00"
        for x in range(size):
            r, g, b, a = pixels[y * size + x]
            raw += struct.pack("BBBB", r, g, b, a)
    compressed = zlib.compress(raw)

    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", compressed)
        + chunk(b"IEND", b"")
    )

# ---------------------------------------------------------------------------
# Drawing primitives
# ---------------------------------------------------------------------------

def blank():
    return [(0, 0, 0, 0)] * (S * S)

def set_px(px, x, y, color):
    if 0 <= x < S and 0 <= y < S:
        px[y * S + x] = color

def fill_rect(px, x, y, w, h, color):
    for dy in range(h):
        for dx in range(w):
            set_px(px, x + dx, y + dy, color)

def draw_outline_rect(px, x, y, w, h, color):
    for dx in range(w):
        set_px(px, x + dx, y,         color)
        set_px(px, x + dx, y + h - 1, color)
    for dy in range(h):
        set_px(px, x,         y + dy, color)
        set_px(px, x + w - 1, y + dy, color)

def draw_row(px, y, xs, color):
    for x in xs:
        set_px(px, x, y, color)

def draw_col(px, x, ys, color):
    for y in ys:
        set_px(px, x, y, color)

def draw_pixels(px, coords, color):
    for x, y in coords:
        set_px(px, x, y, color)

# ---------------------------------------------------------------------------
# Cat sprites  (warm tan, pink inner ears, green eyes)
# ---------------------------------------------------------------------------
# Color palette
CAT_BODY    = (210, 170, 120, 255)
CAT_SHADOW  = (170, 130,  90, 255)
CAT_OUTLINE = ( 80,  55,  30, 255)
CAT_EAR_IN  = (230, 160, 160, 255)
CAT_EYE     = ( 60, 160,  60, 255)
CAT_PUPIL   = ( 20,  20,  20, 255)
CAT_NOSE    = (210, 100, 100, 255)
CAT_MOUTH   = (130,  80,  50, 255)
CAT_WHISKER = (200, 180, 150, 255)
CAT_BLUSH   = (230, 160, 140, 200)
CAT_SHINE   = (255, 255, 255, 200)

def draw_cat(state):
    px = blank()

    # ---- body (sitting blob) ----
    body_coords = [
        # row 18-19: wide base
        *[(x, 18) for x in range(10, 23)],
        *[(x, 19) for x in range( 9, 24)],
        *[(x, 20) for x in range( 9, 24)],
        *[(x, 21) for x in range(10, 23)],
        *[(x, 22) for x in range(11, 22)],
        *[(x, 23) for x in range(12, 21)],
        # tail curls to the right
        *[(x, 22) for x in range(22, 26)],
        (26, 21), (26, 20), (25, 19),
    ]
    draw_pixels(px, body_coords, CAT_BODY)

    # body shadow (lower half)
    shadow = [(x, 21) for x in range(12, 21)] + [(x, 22) for x in range(12, 21)]
    draw_pixels(px, shadow, CAT_SHADOW)

    # ---- head ----
    head = [
        *[(x, 10) for x in range(12, 21)],
        *[(x, 11) for x in range(11, 22)],
        *[(x, 12) for x in range(10, 23)],
        *[(x, 13) for x in range(10, 23)],
        *[(x, 14) for x in range(10, 23)],
        *[(x, 15) for x in range(11, 22)],
        *[(x, 16) for x in range(12, 21)],
        *[(x, 17) for x in range(13, 20)],
    ]
    draw_pixels(px, head, CAT_BODY)

    # ---- ears ----
    # left ear outer
    draw_pixels(px, [(10,9),(11,8),(12,8),(11,9),(10,10)], CAT_BODY)
    draw_pixels(px, [(11,9),(11,10),(12,9)], CAT_EAR_IN)
    # right ear outer
    draw_pixels(px, [(21,9),(20,8),(19,8),(20,9),(21,10)], CAT_BODY)
    draw_pixels(px, [(20,9),(20,10),(19,9)], CAT_EAR_IN)

    # ---- eyes ----
    # left eye
    draw_pixels(px, [(13,13),(14,13)], CAT_EYE)
    draw_pixels(px, [(13,14),(14,14)], CAT_EYE)
    set_px(px, 14, 13, CAT_PUPIL)
    set_px(px, 14, 14, CAT_PUPIL)
    set_px(px, 13, 13, CAT_SHINE)
    # right eye
    draw_pixels(px, [(18,13),(19,13)], CAT_EYE)
    draw_pixels(px, [(18,14),(19,14)], CAT_EYE)
    set_px(px, 19, 13, CAT_PUPIL)
    set_px(px, 19, 14, CAT_PUPIL)
    set_px(px, 18, 13, CAT_SHINE)

    # ---- nose ----
    draw_pixels(px, [(16,15),(16,16)], CAT_NOSE)

    # ---- whiskers ----
    draw_pixels(px, [(8,15),(9,15),(10,15),(11,15)], CAT_WHISKER)
    draw_pixels(px, [(21,15),(22,15),(23,15),(24,15)], CAT_WHISKER)
    draw_pixels(px, [(8,16),(9,16),(10,16)], CAT_WHISKER)
    draw_pixels(px, [(22,16),(23,16),(24,16)], CAT_WHISKER)

    # ---- state-specific expression ----
    if state == "idle":
        # neutral mouth
        draw_pixels(px, [(15,17),(16,17),(17,17)], CAT_MOUTH)
        set_px(px, 14, 17, CAT_MOUTH)
        set_px(px, 18, 17, CAT_MOUTH)

    elif state == "eating":
        # open happy mouth, tongue
        fill_rect(px, 14, 17, 5, 3, (220, 60, 60, 255))
        fill_rect(px, 15, 18, 3, 1, (240, 140, 140, 255))  # tongue
        draw_pixels(px, [(14,17),(18,17),(14,19),(18,19)], CAT_OUTLINE)
        # happy squinted eyes
        draw_pixels(px, [(13,13),(14,13),(13,14),(14,14)], (0,0,0,0))
        draw_pixels(px, [(18,13),(19,13),(18,14),(19,14)], (0,0,0,0))
        draw_pixels(px, [(13,14),(14,13),(15,13)], CAT_OUTLINE)  # left ^
        draw_pixels(px, [(18,13),(19,13),(20,14)], CAT_OUTLINE)  # right ^
        # blush
        draw_pixels(px, [(11,15),(12,15),(12,16)], CAT_BLUSH)
        draw_pixels(px, [(20,15),(21,15),(20,16)], CAT_BLUSH)

    elif state == "fed":
        # happy closed eyes (u u)
        draw_pixels(px, [(13,13),(14,13),(13,14),(14,14)], (0,0,0,0))
        draw_pixels(px, [(18,13),(19,13),(18,14),(19,14)], (0,0,0,0))
        draw_pixels(px, [(12,14),(13,13),(14,13),(15,14)], CAT_OUTLINE)
        draw_pixels(px, [(17,14),(18,13),(19,13),(20,14)], CAT_OUTLINE)
        # small smile
        draw_pixels(px, [(14,17),(15,18),(16,18),(17,18),(18,17)], CAT_MOUTH)
        # blush hearts area
        draw_pixels(px, [(11,15),(12,15),(12,16)], CAT_BLUSH)
        draw_pixels(px, [(20,15),(21,15),(20,16)], CAT_BLUSH)
        # small heart above head
        draw_pixels(px, [(14,7),(15,6),(16,7),(15,8)], (220, 80, 80, 255))

    elif state == "hungry":
        # sad droopy eyes
        draw_pixels(px, [(13,13),(14,13),(13,14),(14,14)], CAT_EYE)
        draw_pixels(px, [(18,13),(19,13),(18,14),(19,14)], CAT_EYE)
        set_px(px, 13, 14, CAT_PUPIL)
        set_px(px, 18, 14, CAT_PUPIL)
        # sad brow
        draw_pixels(px, [(12,12),(13,11),(14,11)], CAT_OUTLINE)
        draw_pixels(px, [(19,11),(20,11),(21,12)], CAT_OUTLINE)
        # wavy sad mouth
        draw_pixels(px, [(14,18),(15,17),(16,17),(17,17),(18,18)], CAT_MOUTH)
        # tear
        draw_pixels(px, [(13,15),(13,16)], (100,160,220,200))

    return make_png(px, S)

# ---------------------------------------------------------------------------
# Dog sprites  (golden, floppy ears, brown nose, tongue out)
# ---------------------------------------------------------------------------
DOG_BODY    = (220, 175, 100, 255)
DOG_SHADOW  = (180, 138,  72, 255)
DOG_EAR     = (185, 130,  65, 255)
DOG_EYE     = ( 60,  38,  20, 255)
DOG_SHINE   = (255, 255, 255, 200)
DOG_NOSE    = ( 50,  30,  20, 255)
DOG_TONGUE  = (230,  90, 100, 255)
DOG_MOUTH   = (120,  70,  40, 255)
DOG_OUTLINE = ( 80,  50,  20, 255)

def draw_dog(state):
    px = blank()

    # body
    body = [*[(x,18) for x in range(9,23)],
            *[(x,19) for x in range(8,24)],
            *[(x,20) for x in range(8,24)],
            *[(x,21) for x in range(9,23)],
            *[(x,22) for x in range(11,22)],
            *[(x,23) for x in range(12,21)]]
    draw_pixels(px, body, DOG_BODY)
    draw_pixels(px, [(x,22) for x in range(12,21)], DOG_SHADOW)

    # head (rounder / wider than cat)
    head = [*[(x,10) for x in range(11,22)],
            *[(x,11) for x in range(10,23)],
            *[(x,12) for x in range( 9,24)],
            *[(x,13) for x in range( 9,24)],
            *[(x,14) for x in range( 9,24)],
            *[(x,15) for x in range(10,23)],
            *[(x,16) for x in range(11,22)],
            *[(x,17) for x in range(12,21)]]
    draw_pixels(px, head, DOG_BODY)

    # floppy ears hanging down sides
    left_ear  = [*[(x,y) for y in range(10,18) for x in range(7,11)]]
    right_ear = [*[(x,y) for y in range(10,18) for x in range(21,25)]]
    draw_pixels(px, left_ear,  DOG_EAR)
    draw_pixels(px, right_ear, DOG_EAR)

    # eyes
    draw_pixels(px, [(12,13),(13,13),(12,14),(13,14)], DOG_EYE)
    draw_pixels(px, [(19,13),(20,13),(19,14),(20,14)], DOG_EYE)
    set_px(px, 12, 13, DOG_SHINE)
    set_px(px, 19, 13, DOG_SHINE)

    # big dog nose
    fill_rect(px, 14, 15, 4, 2, DOG_NOSE)
    set_px(px, 14, 15, (80,50,30,255))  # nostril
    set_px(px, 17, 15, (80,50,30,255))

    # state mouth/expression
    if state == "idle":
        draw_pixels(px, [(14,17),(15,17),(16,17),(17,17)], DOG_MOUTH)
        # small tongue
        draw_pixels(px, [(16,18),(16,17)], DOG_TONGUE)

    elif state == "eating":
        # big open mouth
        fill_rect(px, 13, 17, 7, 3, (180, 60, 60, 255))
        fill_rect(px, 14, 18, 5, 2, DOG_TONGUE)
        draw_pixels(px, [(13,17),(19,17),(13,19),(19,19)], DOG_OUTLINE)
        # happy eyes squint
        draw_pixels(px, [(12,13),(13,13),(12,14),(13,14)], (0,0,0,0))
        draw_pixels(px, [(19,13),(20,13),(19,14),(20,14)], (0,0,0,0))
        draw_pixels(px, [(11,14),(12,13),(13,13),(14,14)], DOG_OUTLINE)
        draw_pixels(px, [(18,14),(19,13),(20,13),(21,14)], DOG_OUTLINE)

    elif state == "fed":
        # content closed eyes
        draw_pixels(px, [(12,13),(13,13),(12,14),(13,14)], (0,0,0,0))
        draw_pixels(px, [(19,13),(20,13),(19,14),(20,14)], (0,0,0,0))
        draw_pixels(px, [(11,14),(12,13),(13,13),(14,14)], DOG_OUTLINE)
        draw_pixels(px, [(18,14),(19,13),(20,13),(21,14)], DOG_OUTLINE)
        draw_pixels(px, [(14,17),(15,17),(16,17),(17,17),(18,17)], DOG_MOUTH)
        draw_pixels(px, [(15,18),(16,18),(17,18)], DOG_TONGUE)
        # little wagging tail hint
        draw_pixels(px, [(24,17),(25,16),(26,16),(26,15)], DOG_EAR)

    elif state == "hungry":
        # droopy eyes
        draw_pixels(px, [(12,13),(13,13),(12,14),(13,14)], DOG_EYE)
        draw_pixels(px, [(19,13),(20,13),(19,14),(20,14)], DOG_EYE)
        set_px(px, 12, 14, (180,50,50,200))  # reddened
        set_px(px, 19, 14, (180,50,50,200))
        # sad brow lines
        draw_pixels(px, [(11,12),(12,11),(13,11)], DOG_OUTLINE)
        draw_pixels(px, [(19,11),(20,11),(21,12)], DOG_OUTLINE)
        # sad mouth
        draw_pixels(px, [(13,18),(14,17),(15,17),(16,17),(17,17),(18,18)], DOG_MOUTH)
        # whimper tear
        draw_pixels(px, [(12,15),(12,16)], (120,180,230,200))

    return make_png(px, S)

# ---------------------------------------------------------------------------
# Raptor sprites  (green scales, slit pupils, toothy grin)
# ---------------------------------------------------------------------------
RAP_BODY    = (  80, 160,  70, 255)
RAP_DARK    = (  50, 110,  45, 255)
RAP_BELLY   = ( 180, 220, 140, 255)
RAP_EYE     = ( 230, 180,  30, 255)
RAP_PUPIL   = (  15,  15,  15, 255)
RAP_TOOTH   = ( 240, 240, 240, 255)
RAP_TONGUE  = ( 210,  50,  70, 255)
RAP_OUTLINE = (  25,  60,  25, 255)
RAP_CLAW    = ( 210, 200, 160, 255)

def draw_raptor(state):
    px = blank()

    # body (hunched forward, more horizontal)
    body = [*[(x,17) for x in range(7,22)],
            *[(x,18) for x in range(6,23)],
            *[(x,19) for x in range(7,23)],
            *[(x,20) for x in range(8,22)],
            *[(x,21) for x in range(9,21)]]
    draw_pixels(px, body, RAP_BODY)
    # belly lighter
    belly = [*[(x,18) for x in range(11,19)],
             *[(x,19) for x in range(11,19)],
             *[(x,20) for x in range(11,18)]]
    draw_pixels(px, belly, RAP_BELLY)
    # tail sweeps right
    tail = [(22,18),(23,17),(24,16),(25,15),(26,15),(26,16),(25,17)]
    draw_pixels(px, tail, RAP_BODY)
    # leg/feet
    draw_pixels(px, [(x,22) for x in range(11,15)], RAP_DARK)
    draw_pixels(px, [(x,22) for x in range(18,22)], RAP_DARK)
    draw_pixels(px, [(x,23) for x in range(10,14)], RAP_DARK)
    draw_pixels(px, [(x,23) for x in range(18,22)], RAP_DARK)
    # claws
    draw_pixels(px, [(9,24),(10,24),(11,24)], RAP_CLAW)
    draw_pixels(px, [(18,24),(19,24),(20,24)], RAP_CLAW)

    # head (pushed forward / snout)
    head = [*[(x,11) for x in range(13,22)],
            *[(x,12) for x in range(11,23)],
            *[(x,13) for x in range(10,24)],
            *[(x,14) for x in range(10,24)],
            *[(x,15) for x in range(10,23)],
            *[(x,16) for x in range(12,22)]]
    draw_pixels(px, head, RAP_BODY)
    # snout protrusion
    snout = [*[(x,14) for x in range(23,27)],
             *[(x,15) for x in range(23,27)]]
    draw_pixels(px, snout, RAP_DARK)

    # eye (slit pupil on yellow)
    draw_pixels(px, [(14,12),(15,12),(14,13),(15,13)], RAP_EYE)
    set_px(px, 14, 13, RAP_PUPIL)
    set_px(px, 15, 13, RAP_PUPIL)

    # teeth row
    teeth_y = 15
    for x in range(16, 26, 2):
        set_px(px, x, teeth_y, RAP_TOOTH)
        set_px(px, x, teeth_y + 1, RAP_TOOTH)

    if state == "idle":
        # smug closed grin
        draw_pixels(px, [(16,16),(17,15),(18,15),(19,15),(20,15),(21,15),(22,16)], RAP_OUTLINE)

    elif state == "eating":
        # wide open jaw
        jaw = [*[(x,16) for x in range(15,26)],
               *[(x,17) for x in range(15,26)]]
        draw_pixels(px, jaw, RAP_DARK)
        # bottom teeth
        for x in range(16,25,2):
            set_px(px, x, 16, RAP_TOOTH)
        # forked tongue
        draw_pixels(px, [(20,17),(20,18),(19,19),(21,19)], RAP_TONGUE)
        # wide eye
        draw_pixels(px, [(13,12),(14,12),(15,12),(16,12)], RAP_EYE)
        draw_pixels(px, [(13,13),(14,13),(15,13),(16,13)], RAP_EYE)
        draw_pixels(px, [(14,13),(15,13)], RAP_PUPIL)

    elif state == "fed":
        # half-lidded satisfied
        draw_pixels(px, [(14,12),(15,12)], RAP_EYE)
        draw_pixels(px, [(13,13),(14,13),(15,13),(16,13)], RAP_EYE)
        draw_pixels(px, [(14,13),(15,13)], RAP_PUPIL)
        draw_pixels(px, [(14,12),(15,12),(16,12),(17,12)], RAP_BODY)  # lid
        # full belly show
        draw_pixels(px, [(x,20) for x in range(10,19)], RAP_BELLY)
        draw_pixels(px, [(x,21) for x in range(10,19)], RAP_BELLY)

    elif state == "hungry":
        # desperate wide eyes
        draw_pixels(px, [(13,11),(14,11),(15,11),(16,11)], RAP_EYE)
        draw_pixels(px, [(13,12),(14,12),(15,12),(16,12)], RAP_EYE)
        draw_pixels(px, [(13,13),(14,13),(15,13),(16,13)], RAP_EYE)
        set_px(px, 14, 12, RAP_PUPIL)
        set_px(px, 15, 12, RAP_PUPIL)
        # drooling
        draw_pixels(px, [(19,16),(19,17),(19,18)], (120,200,220,200))
        draw_pixels(px, [(19,19),(20,19)], (120,200,220,200))

    return make_png(px, S)

# ---------------------------------------------------------------------------
# Angel sprites  (white/gold, halo, multiple eyes)
# ---------------------------------------------------------------------------
ANG_BODY    = (240, 240, 255, 255)
ANG_SHADOW  = (190, 190, 220, 255)
ANG_WING    = (255, 255, 240, 230)
ANG_WING_TIP= (200, 200, 180, 220)
ANG_HALO    = (255, 220,  50, 255)
ANG_EYE     = (  0,   0,   0, 255)
ANG_PUPIL   = (180,  30,  30, 255)  # unsettling red
ANG_GLOW    = (255, 240, 180, 120)
ANG_MOUTH   = (140, 130, 170, 255)
ANG_OUTLINE = (160, 160, 200, 255)

def draw_angel(state):
    px = blank()

    # halo glow behind
    for y in range(5, 9):
        for x in range(9, 24):
            set_px(px, x, y, ANG_GLOW)

    # wings (behind body)
    left_wing  = [*[(x,y) for y in range(11,20) for x in range(2, 10)]]
    right_wing = [*[(x,y) for y in range(11,20) for x in range(22,30)]]
    draw_pixels(px, left_wing,  ANG_WING)
    draw_pixels(px, right_wing, ANG_WING)
    # wing tips
    for y in range(14,20):
        set_px(px, 2, y, ANG_WING_TIP)
        set_px(px, 29, y, ANG_WING_TIP)
    for y in range(17,20):
        set_px(px, 3, y, ANG_WING_TIP)
        set_px(px, 28, y, ANG_WING_TIP)

    # halo ring
    halo_ring = [(x,6) for x in range(11,22)] + \
                [(x,8) for x in range(11,22)] + \
                [(10,7),(22,7)]
    draw_pixels(px, halo_ring, ANG_HALO)

    # body (teardrop shape)
    body = [*[(x,10) for x in range(12,21)],
            *[(x,11) for x in range(10,23)],
            *[(x,12) for x in range( 9,24)],
            *[(x,13) for x in range( 9,24)],
            *[(x,14) for x in range( 9,24)],
            *[(x,15) for x in range(10,23)],
            *[(x,16) for x in range(10,23)],
            *[(x,17) for x in range(11,22)],
            *[(x,18) for x in range(12,21)],
            *[(x,19) for x in range(13,20)],
            *[(x,20) for x in range(13,20)],
            *[(x,21) for x in range(14,19)],
            *[(x,22) for x in range(14,19)],
            *[(x,23) for x in range(15,18)]]
    draw_pixels(px, body, ANG_BODY)
    # subtle gradient / shadow
    shadow_b = [(x,y) for y in range(19,24) for x in range(14,19)]
    draw_pixels(px, shadow_b, ANG_SHADOW)

    # multiple eyes (biblically accurate — 3 pairs arranged in triangle)
    eye_positions = [
        (13,13), (14,13),
        (18,13), (19,13),
        (15,11), (16,11),
    ]
    draw_pixels(px, eye_positions, ANG_EYE)
    # red pupils
    draw_pixels(px, [(13,13),(18,13),(15,11)], ANG_PUPIL)

    if state == "idle":
        # serene expression
        draw_pixels(px, [(14,17),(15,16),(16,16),(17,16),(18,17)], ANG_MOUTH)
        # eye glow rings
        draw_pixels(px, [(12,13),(15,13),(17,13),(20,13),(14,11),(17,11)], ANG_GLOW)

    elif state == "eating":
        # consuming — mouth opens, extra eyes appear
        fill_rect(px, 13, 17, 7, 3, (30, 20, 20, 255))
        draw_pixels(px, [(14,18),(15,18),(16,18),(17,18)], (200,180,200,200))
        # extra eye appears on forehead during consumption
        draw_pixels(px, [(15,10),(16,10)], ANG_EYE)
        set_px(px, 15, 10, ANG_PUPIL)
        # glow intensifies
        for y in range(4,9):
            for x in range(8,25):
                if px[y*S+x][3] > 0:
                    px[y*S+x] = (255, 245, 100, 200)

    elif state == "fed":
        # beatific — all eyes closed in contentment
        for pos in eye_positions:
            set_px(px, pos[0], pos[1], (0,0,0,0))
        # closed eye lines
        draw_pixels(px, [(12,13),(13,13),(14,13),(15,13)], ANG_OUTLINE)
        draw_pixels(px, [(17,13),(18,13),(19,13),(20,13)], ANG_OUTLINE)
        draw_pixels(px, [(14,11),(15,11),(16,11),(17,11)], ANG_OUTLINE)
        # big warm smile
        draw_pixels(px, [(13,17),(14,16),(15,16),(16,16),(17,16),(18,17)], ANG_MOUTH)
        # golden sparkles
        draw_pixels(px, [(5,9),(7,7),(26,8),(28,10)], ANG_HALO)

    elif state == "hungry":
        # unsettling — eyes multiplied and bloodshot
        extra = [(12,12),(20,12),(16,14),(11,15),(21,15)]
        draw_pixels(px, extra, ANG_EYE)
        draw_pixels(px, extra, ANG_PUPIL)
        # veins in eyes
        draw_pixels(px, [(13,12),(14,12)], (180,50,50,200))
        draw_pixels(px, [(18,12),(19,12)], (180,50,50,200))
        # ominous frown
        draw_pixels(px, [(13,18),(14,17),(15,17),(16,17),(17,17),(18,18)], ANG_MOUTH)
        # flicker dark halo
        halo_dark = [(x,6) for x in range(11,22)] + \
                    [(x,8) for x in range(11,22)] + \
                    [(10,7),(22,7)]
        draw_pixels(px, halo_dark, (100,100,80,200))

    return make_png(px, S)

# ---------------------------------------------------------------------------
# Hats
# ---------------------------------------------------------------------------

def draw_hat_party():
    """Colourful striped party hat — tip at top (small y), brim at bottom (large y)."""
    px = blank()
    # cone: narrow at top (y=4), wide at bottom (y=15)
    for y in range(4, 16):
        half = max(1, (y - 3) // 2 + 1)
        for x in range(16 - half, 16 + half):
            stripe = (x + y) % 4
            colors = [(230,60,180,255),(255,200,30,255),(60,180,230,255),(100,230,100,255)]
            set_px(px, x, y, colors[stripe])
    # brim at the base of cone
    for x in range(9, 24):
        set_px(px, x, 15, (220,180,50,255))
        set_px(px, x, 16, (200,160,40,255))
    # pompom at tip
    draw_pixels(px, [(15,3),(16,3),(17,3),(15,4),(16,4),(17,4),(16,2)], (255,255,255,255))
    return make_png(px, S)

def draw_hat_crown():
    """Gold crown with gem."""
    px = blank()
    # main band
    for x in range(8, 24):
        for y in range(14, 18):
            set_px(px, x, y, (210,170,20,255))
    # spikes
    for spike_x, height in [(9,5),(13,4),(16,3),(19,4),(23,5)]:
        for y in range(height, 14):
            set_px(px, spike_x, y, (210,170,20,255))
    # gem in center
    fill_rect(px, 14, 10, 4, 4, (180,30,200,255))
    set_px(px, 15, 10, (220,150,255,255))  # gem shine
    # outline
    draw_pixels(px, [(8,14),(8,17),(23,14),(23,17)], (150,120,10,255))
    # gem dark border
    draw_outline_rect(px, 14, 10, 4, 4, (100,20,130,255))
    return make_png(px, S)

def draw_hat_halo():
    """Golden glowing halo ring floating above."""
    px = blank()
    # outer glow ring (soft)
    glow = [(x,8) for x in range(7,26)] + \
           [(x,12) for x in range(7,26)] + \
           [(6,9),(6,10),(6,11),(25,9),(25,10),(25,11)]
    draw_pixels(px, glow, (255,240,160,80))
    # main gold ring
    ring = [(x,9)  for x in range(8,25)] + \
           [(x,11) for x in range(8,25)] + \
           [(7,10),(24,10)]
    draw_pixels(px, ring, (255,215,0,255))
    # inner bright highlight
    inner = [(x,9) for x in range(10,14)] + [(x,9) for x in range(10,14)]
    draw_pixels(px, inner, (255,245,180,255))
    # shadow underside
    shadow = [(x,11) for x in range(13,22)]
    draw_pixels(px, shadow, (200,160,0,255))
    return make_png(px, S)

def draw_hat_tophat():
    """Classic black top hat with white band."""
    px = blank()
    # brim (wide)
    for x in range(6, 27):
        set_px(px, x, 16, (20,20,20,255))
        set_px(px, x, 17, (20,20,20,255))
    # brim highlight edge
    for x in range(6,27):
        set_px(px, x, 15, (60,60,60,255))
    # hat body
    for y in range(6, 16):
        for x in range(10, 23):
            set_px(px, x, y, (20,20,20,255))
    # white band
    for x in range(10, 23):
        set_px(px, x, 14, (200,200,200,255))
        set_px(px, x, 13, (240,240,240,255))
    # subtle highlight on hat body left edge
    for y in range(6, 13):
        set_px(px, 11, y, (50,50,50,255))
    return make_png(px, S)

def draw_hat_cowboy():
    """Brown cowboy hat with wide brim and dented crown."""
    px = blank()
    brown = (139, 90, 43, 255)
    dark  = (100, 65, 30, 255)
    light = (180, 130, 70, 255)
    band  = (200, 170, 80, 255)
    # wide brim
    for x in range(4, 29):
        for y in range(15, 18):
            set_px(px, x, y, brown)
    # brim edge highlight
    for x in range(4, 29):
        set_px(px, x, 15, light)
    # brim underside shadow
    for x in range(5, 28):
        set_px(px, x, 17, dark)
    # curved brim ends (upturn)
    for y in [13, 14]:
        for x in [4, 5, 27, 28]:
            set_px(px, x, y, brown)
    set_px(px, 4, 13, light)
    set_px(px, 28, 13, light)
    # crown body
    for y in range(7, 15):
        for x in range(9, 24):
            set_px(px, x, y, brown)
    # crown dent (darker indent at top center)
    for x in range(13, 20):
        set_px(px, x, 7, dark)
        set_px(px, x, 8, dark)
    # raised sides of crown
    for y in range(5, 7):
        for x in range(9, 13):
            set_px(px, x, y, brown)
        for x in range(20, 24):
            set_px(px, x, y, brown)
    # crown highlight on left
    for y in range(8, 14):
        set_px(px, 10, y, light)
    # hat band
    for x in range(9, 24):
        set_px(px, x, 14, band)
    return make_png(px, S)

# ---------------------------------------------------------------------------
# Tray icon
# ---------------------------------------------------------------------------

def draw_tray_icon():
    """16x16 small cat face for system tray."""
    size = 16
    px = [(0,0,0,0)] * (size * size)
    def p(x,y,c):
        if 0<=x<size and 0<=y<size: px[y*size+x]=c

    body = (210,170,120,255)
    eye  = (60,160,60,255)
    nose = (210,100,100,255)
    dark = (80,55,30,255)

    # head
    for y in range(3,13):
        for x in range(2,14):
            p(x,y,body)
    # ears
    for y in range(1,4):
        p(2,y,body); p(3,y,body)
        p(12,y,body); p(13,y,body)
    # ear inner
    p(3,2,(230,160,160,255)); p(12,2,(230,160,160,255))
    # eyes
    p(4,6,eye); p(5,6,eye); p(4,7,eye); p(5,7,eye)
    p(10,6,eye); p(11,6,eye); p(10,7,eye); p(11,7,eye)
    p(5,6,(20,20,20,255)); p(11,6,(20,20,20,255))
    # nose
    p(7,9,nose); p(8,9,nose)
    # mouth
    p(6,11,dark); p(7,10,dark); p(8,10,dark); p(9,11,dark)

    return make_png(px, size)

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    out_dir = os.path.dirname(os.path.abspath(__file__))

    pets = {
        "cat":    draw_cat,
        "dog":    draw_dog,
        "raptor": draw_raptor,
        "angel":  draw_angel,
    }
    states = ["idle", "eating", "fed", "hungry"]

    for pet_name, draw_fn in pets.items():
        for state in states:
            data = draw_fn(state)
            fname = os.path.join(out_dir, f"{pet_name}-{state}.png")
            with open(fname, "wb") as f:
                f.write(data)
            print(f"  wrote {fname}")

    hats = {
        "hat-party":  draw_hat_party,
        "hat-crown":  draw_hat_crown,
        "hat-halo":   draw_hat_halo,
        "hat-tophat": draw_hat_tophat,
        "hat-cowboy": draw_hat_cowboy,
    }
    for fname_base, draw_fn in hats.items():
        data = draw_fn()
        fname = os.path.join(out_dir, f"{fname_base}.png")
        with open(fname, "wb") as f:
            f.write(data)
        print(f"  wrote {fname}")

    tray_data = draw_tray_icon()
    tray_path = os.path.join(out_dir, "tray-icon.png")
    with open(tray_path, "wb") as f:
        f.write(tray_data)
    print(f"  wrote {tray_path}")

if __name__ == "__main__":
    main()
