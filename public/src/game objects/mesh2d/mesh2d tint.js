class Example extends Phaser.Scene
{
    meshes = [];
    baseVertices = [];
    cards = [];
    palettes = [];
    paletteIndex = 0;
    waveEnabled = true;
    waveTime = 0;
    swatchGraphics;
    paletteText;
    tintHexText;
    tint2HexText;
    statusText;

    preload ()
    {
        this.load.image('contra', 'assets/pics/contra3.png');
    }

    create ()
    {
        this.palettes = [
            {
                name: 'Sunset Duotone',
                tint: 0xffb36b,
                tint2: 0x3b2c85
            },
            {
                name: 'Cyberpunk Neon',
                tint: 0x38f9ff,
                tint2: 0x8f1166
            },
            {
                name: 'Toxic Acid',
                tint: 0xb8ff3b,
                tint2: 0x164a3b
            },
            {
                name: 'Damage Flash',
                tint: 0xff4444,
                tint2: 0x551111
            },
            {
                name: 'Retro Gold',
                tint: 0xffe066,
                tint2: 0x5c2e14
            }
        ];

        const modes = [
            { label: 'ORIGINAL', desc: 'clearTint() (no tint)', mode: null, dual: false },
            { label: 'MULTIPLY', desc: 'tex * tint', mode: Phaser.TintModes.MULTIPLY, dual: false },
            { label: 'FILL', desc: 'solid tint * alpha', mode: Phaser.TintModes.FILL, dual: false },
            { label: 'ADD', desc: 'tex + tint', mode: Phaser.TintModes.ADD, dual: false },
            { label: 'SCREEN', desc: 'brightens darks', mode: Phaser.TintModes.SCREEN, dual: false },
            { label: 'OVERLAY', desc: 'boosts contrast', mode: Phaser.TintModes.OVERLAY, dual: false },
            { label: 'MULTIPLY_TWO', desc: 'lights=tint, darks=tint2', mode: Phaser.TintModes.MULTIPLY_TWO, dual: true },
            { label: 'MULTIPLY_ADD', desc: 'tex * tint + tint2', mode: Phaser.TintModes.MULTIPLY_ADD, dual: true }
        ];

        //  Header.
        this.add.text(400, 14, 'Mesh2D: Tint Modes & Dual-Color Tinting', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 38, 'Compare Phaser 4 TintModes side-by-side — MULTIPLY_TWO and MULTIPLY_ADD use both setTint() and setTint2().', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        //  Palette swatch bar background and labels.
        this.swatchGraphics = this.add.graphics();

        this.paletteText = this.add.text(28, 70, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0, 0.5);

        this.tintHexText = this.add.text(390, 70, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#e6edf3'
        }).setOrigin(0, 0.5);

        this.tint2HexText = this.add.text(596, 70, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#e6edf3'
        }).setOrigin(0, 0.5);

        //  Build a 4x2 grid of waving Mesh2D cards.
        const cardGraphics = this.add.graphics();
        const cols = 4;
        const cardW = 184;
        const cardH = 216;
        const gapX = 12;
        const gapY = 12;
        const startX = (800 - (cols * cardW + (cols - 1) * gapX)) * 0.5;
        const startY = 98;

        for (let i = 0; i < modes.length; i++)
        {
            const info = modes[i];
            const col = i % cols;
            const row = Math.floor(i / cols);
            const left = startX + col * (cardW + gapX);
            const top = startY + row * (cardH + gapY);
            const cx = left + cardW * 0.5;
            const meshY = top + 110;

            cardGraphics.fillStyle(info.dual ? 0x1a2038 : 0x181c28, 1);
            cardGraphics.fillRoundedRect(left, top, cardW, cardH, 8);
            cardGraphics.lineStyle(info.dual ? 2 : 1, info.dual ? 0xffb36b : 0x2f3b52, 1);
            cardGraphics.strokeRoundedRect(left, top, cardW, cardH, 8);

            //  Subtle checkerboard-style dark backdrop behind the character.
            cardGraphics.fillStyle(0x10131d, 1);
            cardGraphics.fillRoundedRect(left + 12, top + 34, cardW - 24, 148, 6);

            //  Title and optional 2-COLOR pill.
            this.add.text(info.dual ? left + 10 : cx, top + 16, info.label, {
                fontFamily: 'monospace',
                fontSize: '12px',
                fontStyle: 'bold',
                color: info.dual ? '#ffd166' : '#e6edf3'
            }).setOrigin(info.dual ? 0 : 0.5, 0.5);

            if (info.dual)
            {
                cardGraphics.fillStyle(0x4b3316, 1);
                cardGraphics.fillRoundedRect(left + cardW - 56, top + 7, 48, 17, 4);
                this.add.text(left + cardW - 32, top + 16, '2-TINT', {
                    fontFamily: 'monospace',
                    fontSize: '9px',
                    fontStyle: 'bold',
                    color: '#ffd166'
                }).setOrigin(0.5);
            }

            //  Subdivided 4x4 Mesh2D so soft vertex waving shows live mesh deformation.
            const meshData = this.createGridMesh(138, 113, 4);
            const mesh = this.add.mesh2d(cx, meshY, 'contra', meshData.vertices, meshData.indices, true);
            mesh.buildOrderedIndices(2, true);

            this.meshes.push({
                mesh: mesh,
                info: info,
                phase: i * 0.55
            });
            this.baseVertices.push(meshData.vertices.slice());

            this.add.text(cx, top + 199, info.desc, {
                fontFamily: 'monospace',
                fontSize: '10px',
                color: info.dual ? '#f6d38b' : '#8ea4bd'
            }).setOrigin(0.5);
        }

        //  Bottom controls bar.
        this.statusText = this.add.text(400, 574, '', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.applyPalette(0);

        //  Interactive controls.
        this.input.on('pointerdown', () =>
        {
            this.applyPalette((this.paletteIndex + 1) % this.palettes.length);
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.applyPalette((this.paletteIndex + 1) % this.palettes.length);
        });

        this.input.keyboard.on('keydown-ONE', () => { this.applyPalette(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.applyPalette(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.applyPalette(2); });
        this.input.keyboard.on('keydown-FOUR', () => { this.applyPalette(3); });
        this.input.keyboard.on('keydown-FIVE', () => { this.applyPalette(4); });

        this.input.keyboard.on('keydown-W', () =>
        {
            this.waveEnabled = !this.waveEnabled;
            this.updateFooter();
        });
    }

    createGridMesh (width, height, subdivisions)
    {
        const vertices = [];
        const indices = [];
        const halfW = width * 0.5;
        const halfH = height * 0.5;
        const stride = subdivisions + 1;

        for (let row = 0; row <= subdivisions; row++)
        {
            const v = row / subdivisions;
            const y = -halfH + v * height;

            for (let col = 0; col <= subdivisions; col++)
            {
                const u = col / subdivisions;
                const x = -halfW + u * width;
                vertices.push(x, y, u, v);
            }
        }

        for (let row = 0; row < subdivisions; row++)
        {
            for (let col = 0; col < subdivisions; col++)
            {
                const tl = row * stride + col;
                const tr = tl + 1;
                const bl = tl + stride;
                const br = bl + 1;
                indices.push(tl, bl, tr, 0);
                indices.push(tr, bl, br, 0);
            }
        }

        return { vertices, indices };
    }

    formatHex (color)
    {
        return '0x' + color.toString(16).padStart(6, '0');
    }

    applyPalette (index)
    {
        this.paletteIndex = index;
        const palette = this.palettes[index];

        for (let i = 0; i < this.meshes.length; i++)
        {
            const entry = this.meshes[i];
            const mesh = entry.mesh;

            if (entry.info.mode === null)
            {
                mesh.clearTint();
            }
            else
            {
                mesh.setTintMode(entry.info.mode);
                mesh.setTint(palette.tint);
                mesh.setTint2(palette.tint2);
            }
        }

        //  Redraw active palette bar & color swatches.
        const g = this.swatchGraphics;
        g.clear();
        g.fillStyle(0x161b26, 1);
        g.fillRoundedRect(14, 56, 772, 28, 6);
        g.lineStyle(1, 0x2c384e, 1);
        g.strokeRoundedRect(14, 56, 772, 28, 6);

        //  Swatch 1: setTint().
        g.fillStyle(palette.tint, 1);
        g.fillRoundedRect(360, 62, 22, 16, 3);
        g.lineStyle(1, 0xffffff, 0.7);
        g.strokeRoundedRect(360, 62, 22, 16, 3);

        //  Swatch 2: setTint2().
        g.fillStyle(palette.tint2, 1);
        g.fillRoundedRect(566, 62, 22, 16, 3);
        g.lineStyle(1, 0xffffff, 0.7);
        g.strokeRoundedRect(566, 62, 22, 16, 3);

        this.paletteText.setText('Palette ' + (index + 1) + '/' + this.palettes.length + ': ' + palette.name);
        this.tintHexText.setText('setTint(' + this.formatHex(palette.tint) + ')');
        this.tint2HexText.setText('setTint2(' + this.formatHex(palette.tint2) + ')');

        this.updateFooter();
    }

    updateFooter ()
    {
        this.statusText.setText(
            'Click / SPACE: next palette  |  1-5: select palette  |  W: mesh wave (' +
            (this.waveEnabled ? 'ON' : 'OFF') + ')'
        );
    }

    update (time, delta)
    {
        if (this.waveEnabled)
        {
            this.waveTime += delta * 0.003;
        }

        const t = this.waveTime;

        for (let m = 0; m < this.meshes.length; m++)
        {
            const entry = this.meshes[m];
            const verts = entry.mesh.vertices;
            const base = this.baseVertices[m];
            const phase = entry.phase;

            for (let i = 0; i < verts.length; i += 4)
            {
                const bx = base[i];
                const by = base[i + 1];
                const u = base[i + 2];
                const v = base[i + 3];

                const waveX = Math.sin(t * 1.4 + v * 4.5 + phase) * 3.8;
                const waveY = Math.cos(t * 1.1 + u * 4.2 + phase) * 3.2;

                verts[i] = bx + waveX;
                verts[i + 1] = by + waveY;
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#10141d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
