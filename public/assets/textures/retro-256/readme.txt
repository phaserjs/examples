Retro textures, 256 by 256
==========================

Tiling textures for walls, floors, ceilings, doors and crates, in the style of
the first person shooters of the late 1990s. They were made procedurally by
Phaser Studio, for the Phaser examples, and are larger versions of some of the
textures in assets/textures/retro.

Each texture is its own PNG, 256 by 256 pixels. As that is a power of two, a
texture can have mipmaps, which stop it shimmering in the distance, and the GPU
can repeat it. Set the mipmapFilter of the render config to make them:

    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' }

The name of each texture is its theme, then what it is: castle-brick.png,
tech-crate.png, office-marble.png. The themes are castle, crypt, tech,
industrial, neon and office.
