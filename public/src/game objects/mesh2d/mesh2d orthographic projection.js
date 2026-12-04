//  Mesh2D Orthographic Projection — parallel projection preserves straight parallel edges,
//  so even a 2-triangle Mesh2D flips, spins, and tilts into isometric space with ZERO UV kink.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('contra', 'assets/pics/contra3.png');
        this.load.image('grid', 'assets/pics/uv-grid.jpg');
    }

    create ()
    {
        const bg = this.add.graphics();
        bg.fillStyle(0x111827, 1);
        bg.fillRoundedRect(24, 68, 364, 466, 10);
        bg.fillRoundedRect(412, 68, 364, 466, 10);
        bg.lineStyle(1.5, 0x34d399, 0.7);
        bg.strokeRoundedRect(24, 68, 364, 466, 10);
        bg.lineStyle(1.5, 0x60a5fa, 0.7);
        bg.strokeRoundedRect(412, 68, 364, 466, 10);

        this.add.text(400, 26, 'Mesh2D: Orthographic Projection (Zero UV Distortion)', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5);

        this.add.text(400, 50, 'Parallel projection keeps opposite edges parallel — 2 triangles stay razor-straight', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#94a3b8'
        }).setOrigin(0.5);

        this.add.text(206, 92, 'ORTHOGRAPHIC CARD FLIP', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#34d399'
        }).setOrigin(0.5);

        this.add.text(206, 112, '2 triangles — opposite edges stay parallel', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#6ee7b7'
        }).setOrigin(0.5);

        this.add.text(594, 92, 'ISOMETRIC ORTHOGRAPHIC TILE', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#60a5fa'
        }).setOrigin(0.5);

        this.add.text(594, 112, 'Grid lines stay 100% straight at any spin angle', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#93c5fd'
        }).setOrigin(0.5);

        //  Left: 2-triangle orthographic flipping card with contra3 art
        this.cardMesh = this.add.mesh2d(206, 332, 'contra',
            [
                -1, -1, 0, 0,
                -1, 1, 0, 1,
                1, -1, 1, 0,
                1, 1, 1, 1
            ],
            [
                1, 2, 3, 0,
                0, 1, 2, 0
            ],
            true
        ).buildOrderedIndices(2, true).setDepth(10);

        //  Right: 2-triangle orthographic spinning isometric diamond tile using uv-grid
        this.tileMesh = this.add.mesh2d(594, 332, 'grid',
            [
                -1, -1, 0, 0,
                -1, 1, 0, 1,
                1, -1, 1, 0,
                1, 1, 1, 1
            ],
            [
                1, 2, 3, 0,
                0, 1, 2, 0
            ],
            true
        ).buildOrderedIndices(2, true).setDepth(10);

        this.guideGfx = this.add.graphics().setDepth(15);
        this.showGuides = true;

        this.yaw = 0.55;
        this.pitch = 0.35;
        this.manualSteer = false;
        this.phase = 0.6;

        this.input.on('pointermove', pointer =>
        {
            if (pointer.isDown || this.manualSteer)
            {
                this.manualSteer = true;
                this.yaw = ((pointer.x / 800) - 0.5) * Math.PI * 2;
                this.pitch = Phaser.Math.Clamp(((pointer.y / 600) - 0.5) * 2.2, -1.1, 1.1);
            }
        });

        this.input.on('pointerdown', () =>
        {
            this.showGuides = !this.showGuides;
        });

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.showGuides = !this.showGuides;
        });

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.manualSteer = false;
        });

        this.add.text(400, 566, 'DRAG: ORBIT ORTHOGRAPHIC ANGLES  |  CLICK / SPACE: PARALLEL GUIDES  |  R: AUTO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5);
    }

    projectOrtho (mesh, hw, hh, yaw, pitch, roll)
    {
        const corners = [
            [ -hw, -hh, 0 ],
            [ -hw, hh, 0 ],
            [ hw, -hh, 0 ],
            [ hw, hh, 0 ]
        ];

        const cy = Math.cos(yaw);
        const sy = Math.sin(yaw);
        const cp = Math.cos(pitch);
        const sp = Math.sin(pitch);
        const cr = Math.cos(roll);
        const sr = Math.sin(roll);

        const v = mesh.vertices;

        for (let i = 0; i < 4; i++)
        {
            const x0 = corners[i][0];
            const y0 = corners[i][1];

            //  Roll (Z), then Yaw (Y), then Pitch (X) — drop Z with no divide = pure orthographic!
            const xr = x0 * cr - y0 * sr;
            const yr = x0 * sr + y0 * cr;

            const xy = xr * cy;
            const zy = xr * sy;

            const yp = yr * cp - zy * sp;

            v[i * 4] = xy;
            v[i * 4 + 1] = yp;
        }
    }

    drawParallelGuides (mesh, color)
    {
        const g = this.guideGfx;
        const v = mesh.vertices;
        const ox = mesh.x;
        const oy = mesh.y;

        const p0x = ox + v[0], p0y = oy + v[1];
        const p1x = ox + v[4], p1y = oy + v[5];
        const p2x = ox + v[8], p2y = oy + v[9];
        const p3x = ox + v[12], p3y = oy + v[13];

        //  Draw outer border + extended parallel guide rails showing zero convergence
        g.lineStyle(2, color, 0.9);
        g.strokePoints([
            { x: p0x, y: p0y },
            { x: p2x, y: p2y },
            { x: p3x, y: p3y },
            { x: p1x, y: p1y }
        ], true);

        g.lineStyle(1, 0xfef08a, 0.45);
        g.lineBetween(p1x, p1y, p2x, p2y);

        //  Extend top and bottom edges slightly to illustrate they remain strictly parallel
        const extend = (ax, ay, bx, by) =>
        {
            const dx = (bx - ax) * 0.25;
            const dy = (by - ay) * 0.25;
            g.lineBetween(ax - dx, ay - dy, bx + dx, by + dy);
        };

        g.lineStyle(1, color, 0.35);
        extend(p0x, p0y, p2x, p2y);
        extend(p1x, p1y, p3x, p3y);
    }

    update (time, delta)
    {
        if (!this.manualSteer)
        {
            this.phase += Math.min(delta, 50) / 1000;
            this.yaw = this.phase * 1.1;
            this.pitch = Math.sin(this.phase * 0.7) * 0.35;
        }

        //  Left: orthographic card flip around Y with slight pitch
        this.projectOrtho(this.cardMesh, 128, 105, this.yaw, this.pitch, 0);

        //  Right: orthographic isometric diamond floor spinning smoothly around its normal
        this.projectOrtho(this.tileMesh, 118, 118, 0, 0.96, this.yaw * 0.75);

        this.guideGfx.clear();
        if (this.showGuides)
        {
            this.drawParallelGuides(this.cardMesh, 0x34d399);
            this.drawParallelGuides(this.tileMesh, 0x60a5fa);
        }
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
