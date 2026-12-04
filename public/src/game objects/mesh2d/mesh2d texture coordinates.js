//  Mesh2D Texture Coordinates (UV Mapping) — side-by-side UV source inspector and rendered mesh.
//  Drag the three colored UV handles on the left texture to warp which region of the image
//  gets painted onto the fixed 2D triangle on the right, without moving a single mesh vertex!

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grid', 'assets/pics/uv-grid.jpg');
    }

    create ()
    {
        const bg = this.add.graphics();
        bg.fillStyle(0x111827, 1);
        bg.fillRoundedRect(24, 68, 364, 466, 10);
        bg.fillRoundedRect(412, 68, 364, 466, 10);
        bg.lineStyle(1.5, 0x38bdf8, 0.7);
        bg.strokeRoundedRect(24, 68, 364, 466, 10);
        bg.lineStyle(1.5, 0xc084fc, 0.7);
        bg.strokeRoundedRect(412, 68, 364, 466, 10);

        this.add.text(400, 26, 'Mesh2D: Texture Coordinates (UV Space -> Screen Space)', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5);

        this.add.text(400, 50, 'Each vertex is [x, y, u, v] — moving (u, v) slides the sampled texture without moving the mesh', {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#94a3b8'
        }).setOrigin(0.5);

        this.add.text(206, 92, 'SOURCE TEXTURE (UV 0..1)', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5);

        this.add.text(206, 112, 'Drag handles A, B, C to sample any region', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#7dd3fc'
        }).setOrigin(0.5);

        this.add.text(594, 92, 'RENDERED MESH2D TRIANGLE', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#c084fc'
        }).setOrigin(0.5);

        this.add.text(594, 112, 'Fixed screen vertices — only (u, v) changes', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#e9d5ff'
        }).setOrigin(0.5);

        //  Left pane: full source texture (280x280) representing UV space [0..1, 0..1]
        this.uvBox = { x: 66, y: 146, size: 280 };
        this.add.image(this.uvBox.x, this.uvBox.y, 'grid')
            .setOrigin(0, 0)
            .setDisplaySize(this.uvBox.size, this.uvBox.size)
            .setAlpha(0.88)
            .setDepth(2);

        //  UV axis annotations on the source texture
        this.add.text(this.uvBox.x, this.uvBox.y - 14, '(0, 0)', { fontFamily: 'monospace', fontSize: '10px', color: '#94a3b8' });
        this.add.text(this.uvBox.x + this.uvBox.size, this.uvBox.y - 14, '(1, 0)', { fontFamily: 'monospace', fontSize: '10px', color: '#94a3b8' }).setOrigin(1, 0);
        this.add.text(this.uvBox.x, this.uvBox.y + this.uvBox.size + 4, '(0, 1)', { fontFamily: 'monospace', fontSize: '10px', color: '#94a3b8' });
        this.add.text(this.uvBox.x + this.uvBox.size, this.uvBox.y + this.uvBox.size + 4, '(1, 1)', { fontFamily: 'monospace', fontSize: '10px', color: '#94a3b8' }).setOrigin(1, 0);

        //  Right pane: fixed equilateral Mesh2D triangle rendered using the live UV coords
        this.mesh = this.add.mesh2d(594, 306, 'grid',
            [
                0, -135, 0.5, 0.1,    //  Vertex A (top)
                -138, 105, 0.12, 0.85, //  Vertex B (bottom-left)
                138, 105, 0.88, 0.85   //  Vertex C (bottom-right)
            ],
            [
                0, 1, 2, 0
            ],
            true
        ).setDepth(4);

        this.overlayGfx = this.add.graphics().setDepth(10);

        //  Three color-coded draggable UV handles on the left texture + matching badges on the right mesh
        const handleMeta = [
            { name: 'A', color: 0x38bdf8, hex: '#38bdf8', vertIdx: 0 },
            { name: 'B', color: 0xf472b6, hex: '#f472b6', vertIdx: 1 },
            { name: 'C', color: 0xfacc15, hex: '#facc15', vertIdx: 2 }
        ];

        this.uvCoords = [
            { u: 0.5, v: 0.12 },
            { u: 0.14, v: 0.82 },
            { u: 0.86, v: 0.82 }
        ];

        this.handles = [];
        this.autoAnimate = true;
        this.animMode = 0;
        this.phase = 0.4;

        handleMeta.forEach((meta, idx) =>
        {
            const circle = this.add.circle(0, 0, 12, meta.color, 1)
                .setStrokeStyle(2.5, 0x0f172a)
                .setDepth(15)
                .setInteractive({ draggable: true, useHandCursor: true });

            const label = this.add.text(0, 0, meta.name, {
                fontFamily: 'monospace',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#0f172a'
            }).setOrigin(0.5).setDepth(16);

            //  Matching static corner badge on the rendered Mesh2D triangle
            const vx = this.mesh.x + this.mesh.vertices[meta.vertIdx * 4];
            const vy = this.mesh.y + this.mesh.vertices[meta.vertIdx * 4 + 1];
            this.add.circle(vx, vy, 11, meta.color, 1).setStrokeStyle(2, 0x0f172a).setDepth(15);
            this.add.text(vx, vy, meta.name, {
                fontFamily: 'monospace',
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#0f172a'
            }).setOrigin(0.5).setDepth(16);

            circle.on('dragstart', () =>
            {
                this.autoAnimate = false;
            });

            circle.on('drag', (pointer, dragX, dragY) =>
            {
                const u = Phaser.Math.Clamp((dragX - this.uvBox.x) / this.uvBox.size, 0, 1);
                const v = Phaser.Math.Clamp((dragY - this.uvBox.y) / this.uvBox.size, 0, 1);
                this.uvCoords[idx].u = u;
                this.uvCoords[idx].v = v;
            });

            this.handles.push({ circle, label, meta });
        });

        //  Live numeric UV vertex readout inside both cards
        this.readoutLeft = this.add.text(206, 482, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#e2e8f0',
            align: 'center',
            lineSpacing: 4
        }).setOrigin(0.5).setDepth(12);

        this.readoutRight = this.add.text(594, 482, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#e9d5ff',
            align: 'center',
            lineSpacing: 4
        }).setOrigin(0.5).setDepth(12);

        this.input.keyboard.addKey('ONE').on('down', () =>
        {
            this.animMode = 0;
            this.autoAnimate = true;
        });

        this.input.keyboard.addKey('TWO').on('down', () =>
        {
            this.animMode = 1;
            this.autoAnimate = true;
        });

        this.input.keyboard.addKey('THREE').on('down', () =>
        {
            this.animMode = 2;
            this.autoAnimate = true;
        });

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.autoAnimate = !this.autoAnimate;
        });

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.animMode = 0;
            this.autoAnimate = true;
        });

        this.add.text(400, 566, 'DRAG A/B/C ON TEXTURE: EDIT UVs  |  1: ROTATE  |  2: ZOOM  |  3: PAN  |  SPACE: PAUSE', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        if (this.autoAnimate)
        {
            this.phase += Math.min(delta, 50) / 1000;

            if (this.animMode === 0)
            {
                //  Rotate the UV sampling triangle around the texture center
                const a = this.phase * 0.9;
                const r = 0.42;
                for (let i = 0; i < 3; i++)
                {
                    const ang = a + (i * Math.PI * 2) / 3 - Math.PI / 2;
                    this.uvCoords[i].u = 0.5 + Math.cos(ang) * r;
                    this.uvCoords[i].v = 0.5 + Math.sin(ang) * r;
                }
            }
            else if (this.animMode === 1)
            {
                //  Breathe/zoom the UV triangle radius (smaller UV triangle = zoomed-in texture!)
                const r = 0.14 + (Math.sin(this.phase * 1.8) * 0.5 + 0.5) * 0.34;
                for (let i = 0; i < 3; i++)
                {
                    const ang = (i * Math.PI * 2) / 3 - Math.PI / 2;
                    this.uvCoords[i].u = 0.5 + Math.cos(ang) * r;
                    this.uvCoords[i].v = 0.5 + Math.sin(ang) * r;
                }
            }
            else
            {
                //  Pan a compact UV window smoothly across the entire grid
                const cx = 0.5 + Math.cos(this.phase * 1.2) * 0.25;
                const cy = 0.5 + Math.sin(this.phase * 0.9) * 0.25;
                const r = 0.22;
                for (let i = 0; i < 3; i++)
                {
                    const ang = (i * Math.PI * 2) / 3 - Math.PI / 2;
                    this.uvCoords[i].u = cx + Math.cos(ang) * r;
                    this.uvCoords[i].v = cy + Math.sin(ang) * r;
                }
            }
        }

        //  Write live (u, v) coordinates into the Mesh2D vertex buffer
        const v = this.mesh.vertices;
        const pts = [];

        for (let i = 0; i < 3; i++)
        {
            const uv = this.uvCoords[i];
            v[i * 4 + 2] = uv.u;
            v[i * 4 + 3] = uv.v;

            const hx = this.uvBox.x + uv.u * this.uvBox.size;
            const hy = this.uvBox.y + uv.v * this.uvBox.size;
            this.handles[i].circle.setPosition(hx, hy);
            this.handles[i].label.setPosition(hx, hy);
            pts.push({ x: hx, y: hy });
        }

        //  Draw live UV sampling triangle on the left texture and crisp outline on the right mesh
        const g = this.overlayGfx;
        g.clear();

        g.fillStyle(0xffffff, 0.16);
        g.fillTriangle(pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y);
        g.lineStyle(2.5, 0xffffff, 0.95);
        g.strokeTriangle(pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y);

        g.lineStyle(2, 0xc084fc, 0.9);
        g.strokeTriangle(
            this.mesh.x + v[0], this.mesh.y + v[1],
            this.mesh.x + v[4], this.mesh.y + v[5],
            this.mesh.x + v[8], this.mesh.y + v[9]
        );

        //  Update live numeric UV readouts
        const f = n => n.toFixed(2);
        this.readoutLeft.setText([
            `A:(${f(this.uvCoords[0].u)}, ${f(this.uvCoords[0].v)})  B:(${f(this.uvCoords[1].u)}, ${f(this.uvCoords[1].v)})`,
            `C:(${f(this.uvCoords[2].u)}, ${f(this.uvCoords[2].v)})`
        ]);

        const modeNames = [ 'AUTO: ROTATE UV', 'AUTO: ZOOM UV', 'AUTO: PAN UV' ];
        this.readoutRight.setText([
            this.autoAnimate ? modeNames[this.animMode] : 'MANUAL DRAG MODE',
            'Smaller UV triangle = magnified texture'
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0b1020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
