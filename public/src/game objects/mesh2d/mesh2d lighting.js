class Example extends Phaser.Scene
{
    meshLit;
    meshUnlit;
    baseVertices = [];
    gridRes = 24;
    keyLight;
    rimLight;
    lightOverlay;
    wireOverlay;
    autoOrbit = true;
    warpEnabled = true;
    showWireframe = false;
    compareUnlit = true;
    warpTime = 0;
    orbitTime = 0;
    materials = [];
    materialIndex = 0;
    rightTitleText;
    rightSubText;
    badgeText;
    footerText;

    preload ()
    {
        this.load.image('gold', [ 'assets/textures/gold.png', 'assets/textures/gold-n.png' ]);
        this.load.image('stones', [ 'assets/normal-maps/stones.png', 'assets/normal-maps/stones_n.png' ]);
        this.load.image('alien', [ 'assets/textures/alien-metal.jpg', 'assets/textures/alien-metal-n.jpg' ]);
    }

    create ()
    {
        this.materials = [
            { key: 'gold', name: 'Hammered Gold' },
            { key: 'stones', name: 'Carved Stones' },
            { key: 'alien', name: 'Alien Metal' }
        ];

        //  Header.
        this.add.text(400, 14, 'Mesh2D: Normal-Mapped Dynamic Lighting', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0).setDepth(30);

        this.add.text(400, 38, 'Phaser Lights and self-shadowing normal maps illuminate deformed Mesh2D geometry in real time.', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0).setDepth(30);

        //  Panel frames for side-by-side comparison.
        const panelBg = this.add.graphics().setDepth(0);

        //  Left panel: Lit Mesh2D.
        panelBg.fillStyle(0x141925, 1);
        panelBg.fillRoundedRect(20, 64, 370, 444, 10);
        panelBg.lineStyle(2, 0xffc864, 0.75);
        panelBg.strokeRoundedRect(20, 64, 370, 444, 10);

        //  Right panel: Unlit comparison (toggleable).
        panelBg.fillStyle(0x141925, 1);
        panelBg.fillRoundedRect(410, 64, 370, 444, 10);
        panelBg.lineStyle(1, 0x3b4b66, 1);
        panelBg.strokeRoundedRect(410, 64, 370, 444, 10);

        this.add.text(205, 80, 'setLighting(true)', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5, 0).setDepth(30);

        this.add.text(205, 100, 'Normal map + Key & Rim Lights + selfShadow', {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#c9b382'
        }).setOrigin(0.5, 0).setDepth(30);

        this.rightTitleText = this.add.text(595, 80, 'setLighting(false)', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#a9b8cc'
        }).setOrigin(0.5, 0).setDepth(30);

        this.rightSubText = this.add.text(595, 100, 'Same deformed Mesh2D without lighting', {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#7d8fa6'
        }).setOrigin(0.5, 0).setDepth(30);

        //  Construct a smooth subdivided grid mesh shared by both panels.
        const res = this.gridRes;
        const size = 278;
        const vertices = [];
        const indices = [];

        for (let row = 0; row < res; row++)
        {
            const v = row / (res - 1);
            const y = (v - 0.5) * size;

            for (let col = 0; col < res; col++)
            {
                const u = col / (res - 1);
                const x = (u - 0.5) * size;
                vertices.push(x, y, u, v);
            }
        }

        for (let row = 0; row < res - 1; row++)
        {
            for (let col = 0; col < res - 1; col++)
            {
                const i = row * res + col;
                indices.push(i, i + 1, i + res, 0);
                indices.push(i + res + 1, i + 1, i + res, 0);
            }
        }

        this.baseVertices = vertices.slice();

        //  Left mesh: lit with normal map + selfShadow.
        this.meshLit = this.add.mesh2d(205, 310, 'gold', vertices, indices, true);
        this.meshLit.buildOrderedIndices(2, true);
        this.meshLit.setLighting(true);
        this.meshLit.setDepth(5);

        //  Right mesh: shares the exact same live deformed vertex array for 1:1 comparison.
        this.meshUnlit = this.add.mesh2d(595, 310, 'gold', vertices, indices, true);
        this.meshUnlit.buildOrderedIndices(2, true);
        this.meshUnlit.setLighting(false);
        this.meshUnlit.setDepth(5);

        //  Enable Phaser Lights: dark cool ambient + warm key light + cool rim light.
        this.lights.enable().setAmbientColor(0x223044);
        this.keyLight = this.lights.addLight(205, 265, 320, 0xffe4ad, 2.7);
        this.rimLight = this.lights.addLight(120, 400, 240, 0x4ca6ff, 1.25);

        //  Unlit overlays for optional wireframe and visible light source indicators.
        this.wireOverlay = this.add.graphics().setDepth(15);
        this.lightOverlay = this.add.graphics().setDepth(25);

        this.badgeText = this.add.text(400, 534, '', {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#ffd166',
            backgroundColor: '#1b2436',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5).setDepth(30);

        this.footerText = this.add.text(400, 574, '', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5).setDepth(30);

        this.updateLabels();

        //  Move pointer over the canvas to aim the key light manually.
        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.x > 0 && pointer.x < 800 && pointer.y > 0 && pointer.y < 600)
            {
                this.autoOrbit = false;
                this.keyLight.x = pointer.x;
                this.keyLight.y = pointer.y;
                this.updateLabels();
            }
        });

        this.input.on('pointerdown', () =>
        {
            this.cycleMaterial();
        });

        this.input.keyboard.on('keydown-T', () =>
        {
            this.cycleMaterial();
        });

        this.input.keyboard.on('keydown-L', () =>
        {
            this.compareUnlit = !this.compareUnlit;
            this.meshUnlit.setLighting(!this.compareUnlit);
            this.updateLabels();
        });

        this.input.keyboard.on('keydown-W', () =>
        {
            this.showWireframe = !this.showWireframe;

            if (!this.showWireframe)
            {
                this.wireOverlay.clear();
            }

            this.updateLabels();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.warpEnabled = !this.warpEnabled;
            this.updateLabels();
        });

        this.input.keyboard.on('keydown-R', () =>
        {
            this.autoOrbit = true;
            this.updateLabels();
        });
    }

    cycleMaterial ()
    {
        this.materialIndex = (this.materialIndex + 1) % this.materials.length;
        const mat = this.materials[this.materialIndex];
        this.meshLit.setTexture(mat.key);
        this.meshUnlit.setTexture(mat.key);
        this.updateLabels();
    }

    updateLabels ()
    {
        const mat = this.materials[this.materialIndex];

        if (this.compareUnlit)
        {
            this.rightTitleText.setText('setLighting(false)').setColor('#a9b8cc');
            this.rightSubText.setText('Same deformed Mesh2D without lighting').setColor('#7d8fa6');
        }
        else
        {
            this.rightTitleText.setText('setLighting(true)').setColor('#ffd166');
            this.rightSubText.setText('Both meshes lit — drag light across panels!').setColor('#c9b382');
        }

        this.badgeText.setText(
            'Material: ' + mat.name +
            '  |  Light: ' + (this.autoOrbit ? 'AUTO-ORBIT' : 'POINTER') +
            '  |  Wireframe: ' + (this.showWireframe ? 'ON' : 'OFF')
        );

        this.footerText.setText(
            'Move pointer: aim light  |  Click / T: material  |  L: right lighting  |  W: wireframe  |  SPACE: warp  |  R: orbit'
        );
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) * 0.001;

        if (this.warpEnabled)
        {
            this.warpTime += dt;
        }

        this.orbitTime += dt;

        //  Smooth low-frequency simplex noise warp across normalized UV coordinates.
        const v = this.meshLit.vertices;
        const src = this.baseVertices;

        const noiseConfigX = {
            noiseCells: [ 2, 2, 1 ],
            noiseSeed: [ 2, 3, 4 ],
            noiseFlow: this.warpTime * 0.55,
            noiseIterations: 2,
            noiseContributionPower: 2
        };
        const noiseConfigY = {
            noiseCells: [ 2, 2, 1 ],
            noiseSeed: [ 5, 6, 7 ],
            noiseFlow: this.warpTime * 0.55,
            noiseIterations: 2,
            noiseContributionPower: 2
        };

        for (let i = 0; i < v.length; i += 4)
        {
            const bx = src[i];
            const by = src[i + 1];
            const vec = [ src[i + 2], src[i + 3] ];

            v[i] = bx + Phaser.Math.HashSimplex(vec, noiseConfigX) * 20;
            v[i + 1] = by + Phaser.Math.HashSimplex(vec, noiseConfigY) * 20;
        }

        //  Animate lights.
        if (this.autoOrbit)
        {
            const cx = this.compareUnlit ? 205 : 400;
            const rx = this.compareUnlit ? 110 : 240;
            const ry = 100;
            this.keyLight.x = cx + Math.cos(this.orbitTime * 1.15) * rx;
            this.keyLight.y = 310 + Math.sin(this.orbitTime * 1.55) * ry;
        }

        this.rimLight.x = 205 + Math.cos(-this.orbitTime * 0.7 + 2.4) * 140;
        this.rimLight.y = 310 + Math.sin(-this.orbitTime * 0.7 + 2.4) * 140;

        //  Draw visible glowing light source markers so the light direction is unmistakable.
        const lg = this.lightOverlay;
        lg.clear();

        //  Subtle light falloff ring around key light.
        lg.lineStyle(1, 0xffe4ad, 0.22);
        lg.strokeCircle(this.keyLight.x, this.keyLight.y, 64);

        //  Warm key light glow orb.
        lg.fillStyle(0xffc966, 0.16);
        lg.fillCircle(this.keyLight.x, this.keyLight.y, 26);
        lg.fillStyle(0xffe4ad, 0.42);
        lg.fillCircle(this.keyLight.x, this.keyLight.y, 13);
        lg.fillStyle(0xffffff, 0.95);
        lg.fillCircle(this.keyLight.x, this.keyLight.y, 5);

        //  Cool rim light orb.
        lg.fillStyle(0x4ca6ff, 0.18);
        lg.fillCircle(this.rimLight.x, this.rimLight.y, 16);
        lg.fillStyle(0x88ccff, 0.75);
        lg.fillCircle(this.rimLight.x, this.rimLight.y, 5);

        //  Optional wireframe overlay revealing the live deformed triangles.
        if (this.showWireframe)
        {
            this.drawWireframe();
        }
    }

    drawWireframe ()
    {
        const g = this.wireOverlay;
        g.clear();
        g.lineStyle(1, 0x6ce5ff, 0.28);

        const verts = this.meshLit.vertices;
        const res = this.gridRes;
        const offsets = [
            { x: this.meshLit.x, y: this.meshLit.y },
            { x: this.meshUnlit.x, y: this.meshUnlit.y }
        ];

        for (let o = 0; o < offsets.length; o++)
        {
            const ox = offsets[o].x;
            const oy = offsets[o].y;

            //  Draw grid lines every 2 rows/cols so wireframe stays crisp and readable.
            for (let row = 0; row < res; row += 2)
            {
                g.beginPath();
                for (let col = 0; col < res; col++)
                {
                    const idx = (row * res + col) * 4;
                    const px = ox + verts[idx];
                    const py = oy + verts[idx + 1];
                    if (col === 0)
                    {
                        g.moveTo(px, py);
                    }
                    else
                    {
                        g.lineTo(px, py);
                    }
                }
                g.strokePath();
            }

            for (let col = 0; col < res; col += 2)
            {
                g.beginPath();
                for (let row = 0; row < res; row++)
                {
                    const idx = (row * res + col) * 4;
                    const px = ox + verts[idx];
                    const py = oy + verts[idx + 1];
                    if (row === 0)
                    {
                        g.moveTo(px, py);
                    }
                    else
                    {
                        g.lineTo(px, py);
                    }
                }
                g.strokePath();
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0e121c',
    parent: 'phaser-example',
    scene: Example,
    render: {
        selfShadow: true
    }
};

const game = new Phaser.Game(config);
