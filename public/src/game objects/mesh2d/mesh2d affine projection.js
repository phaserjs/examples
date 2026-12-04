//  Mesh2D uses 2D affine texture mapping (no 3D perspective-correct UV divide).
//  Skewing a 2-triangle quad into a trapezoid produces an unmistakable diagonal UV kink.
//  Subdividing the same trapezoid into a denser 2D grid smooths the affine distortion.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grid', 'assets/pics/uv-grid.jpg');
    }

    create ()
    {
        //  Subtle studio backdrop and side-by-side comparison cards
        const bg = this.add.graphics();
        bg.fillStyle(0x111827, 1);
        bg.fillRoundedRect(24, 68, 364, 466, 10);
        bg.fillRoundedRect(412, 68, 364, 466, 10);
        bg.lineStyle(1.5, 0xf59e0b, 0.7);
        bg.strokeRoundedRect(24, 68, 364, 466, 10);
        bg.lineStyle(1.5, 0x38bdf8, 0.7);
        bg.strokeRoundedRect(412, 68, 364, 466, 10);

        this.add.text(400, 26, 'Mesh2D: Affine Projection Kink vs. Grid Subdivision', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5);

        this.add.text(400, 50, 'Mesh2D has no 3D 1/w perspective divide — trapezoids shear along triangle seams', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#94a3b8'
        }).setOrigin(0.5);

        this.add.text(206, 92, '1x1 QUAD (2 TRIANGLES)', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fbbf24'
        }).setOrigin(0.5);

        this.add.text(206, 112, 'Notice the sharp kink across the diagonal seam', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#fcd34d'
        }).setOrigin(0.5);

        this.rightTitle = this.add.text(594, 92, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5);

        this.add.text(594, 112, 'Same trapezoid subdivided into smaller triangles', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#7dd3fc'
        }).setOrigin(0.5);

        //  Left mesh: bare 1x1 quad (2 triangles) — maximally exposes affine UV shear
        this.leftMesh = this.buildGridMesh(206, 330, 1);

        //  Right mesh: selectable subdivided grid (defaults to 8x8 = 128 triangles)
        this.subdivOptions = [ 1, 2, 4, 8, 12 ];
        this.subdivIndex = 3;
        this.rightMesh = null;
        this.rebuildRightMesh();

        //  Wireframe & diagonal seam highlight overlay
        this.wireGfx = this.add.graphics().setDepth(20);
        this.showWireframe = true;

        //  Tilt angle state (auto-rocks dramatically, or drag/move pointer to steer)
        this.tilt = 0.65;
        this.manualSteer = false;
        this.autoPhase = 0.7;

        this.input.on('pointermove', pointer =>
        {
            if (pointer.isDown || this.manualSteer)
            {
                this.manualSteer = true;
                this.tilt = Phaser.Math.Clamp(((pointer.x / 800) - 0.5) * 1.65, -0.82, 0.82);
            }
        });

        this.input.on('pointerdown', () =>
        {
            this.showWireframe = !this.showWireframe;
        });

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.showWireframe = !this.showWireframe;
        });

        this.input.keyboard.addKey('UP').on('down', () =>
        {
            this.subdivIndex = Math.min(this.subdivOptions.length - 1, this.subdivIndex + 1);
            this.rebuildRightMesh();
        });

        this.input.keyboard.addKey('DOWN').on('down', () =>
        {
            this.subdivIndex = Math.max(0, this.subdivIndex - 1);
            this.rebuildRightMesh();
        });

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.manualSteer = false;
        });

        this.add.text(400, 566, 'DRAG: TILT PERSPECTIVE  |  UP/DOWN: SUBDIVISIONS  |  CLICK/SPACE: WIREFRAME  |  R: AUTO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5);
    }

    buildGridMesh (cx, cy, segs)
    {
        const vertices = [];
        const indices = [];
        const cols = segs + 1;

        for (let row = 0; row <= segs; row++)
        {
            const v = row / segs;
            for (let col = 0; col <= segs; col++)
            {
                const u = col / segs;
                vertices.push(0, 0, u, v);
            }
        }

        for (let row = 0; row < segs; row++)
        {
            for (let col = 0; col < segs; col++)
            {
                const a = row * cols + col;
                const b = a + 1;
                const c = a + cols;
                const d = c + 1;
                indices.push(a, c, b, 0);
                indices.push(b, c, d, 0);
            }
        }

        const mesh = this.add.mesh2d(cx, cy, 'grid', vertices, indices, true)
            .buildOrderedIndices(2, true)
            .setDepth(10);

        mesh.setData('segs', segs);

        return mesh;
    }

    rebuildRightMesh ()
    {
        if (this.rightMesh)
        {
            this.rightMesh.destroy();
        }

        const segs = this.subdivOptions[this.subdivIndex];
        this.rightMesh = this.buildGridMesh(594, 330, segs);
        this.rightTitle.setText(`${segs}x${segs} GRID (${segs * segs * 2} TRIANGLES)`);
    }

    projectTrapezoid (mesh, tiltAngle)
    {
        const segs = mesh.getData('segs');
        const verts = mesh.vertices;
        const halfSize = 135;
        const fov = 340;
        const cosA = Math.cos(tiltAngle);
        const sinA = Math.sin(tiltAngle);

        let ptr = 0;
        for (let row = 0; row <= segs; row++)
        {
            const ny = (row / segs) * 2 - 1;
            const localY = ny * halfSize;

            for (let col = 0; col <= segs; col++)
            {
                const nx = (col / segs) * 2 - 1;
                const localX = nx * halfSize;

                //  Rotate around Y axis and apply perspective foreshortening to vertex positions
                const rx = localX * cosA;
                const rz = localX * sinA;
                const persp = fov / (fov - rz * 1.15);

                verts[ptr] = rx * persp;
                verts[ptr + 1] = localY * persp;
                ptr += 4;
            }
        }
    }

    drawOverlay (mesh, color, highlightSeam)
    {
        const g = this.wireGfx;
        const v = mesh.vertices;
        const ind = mesh.indices;
        const ox = mesh.x;
        const oy = mesh.y;

        g.lineStyle(1, color, highlightSeam ? 0.85 : 0.35);

        for (let i = 0; i < ind.length; i += 4)
        {
            const a = ind[i] * 4;
            const b = ind[i + 1] * 4;
            const c = ind[i + 2] * 4;
            g.strokeTriangle(
                ox + v[a], oy + v[a + 1],
                ox + v[b], oy + v[b + 1],
                ox + v[c], oy + v[c + 1]
            );
        }

        //  Highlight the diagonal shared edge on the 1x1 quad where the UV kink occurs
        if (highlightSeam)
        {
            g.lineStyle(3, 0xfef08a, 1);
            g.lineBetween(ox + v[4], oy + v[5], ox + v[8], oy + v[9]);
        }
    }

    update (time, delta)
    {
        if (!this.manualSteer)
        {
            this.autoPhase += Math.min(delta, 50) / 1000;
            this.tilt = Math.sin(this.autoPhase * 1.05) * 0.78;
        }

        this.projectTrapezoid(this.leftMesh, this.tilt);
        this.projectTrapezoid(this.rightMesh, this.tilt);

        this.wireGfx.clear();
        if (this.showWireframe)
        {
            this.drawOverlay(this.leftMesh, 0xf59e0b, true);
            this.drawOverlay(this.rightMesh, 0x38bdf8, false);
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
