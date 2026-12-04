//  Mesh2D flipV — demonstrates why the `flipV` flag exists on Mesh2D.
//  WebGL textures treat v=0 as the bottom, while 2D/canvas UV data often puts v=0 at the top.
//  Setting `flipV = true` flips texture V coordinates (1 - v) without moving any vertices.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grid', 'assets/pics/uv-grid.jpg');
        this.load.image('contra', 'assets/pics/contra3.png');
    }

    create ()
    {
        const bg = this.add.graphics();
        bg.fillStyle(0x111827, 1);
        bg.fillRoundedRect(24, 72, 364, 456, 10);
        bg.fillRoundedRect(412, 72, 364, 456, 10);
        bg.lineStyle(1.5, 0xf43f5e, 0.75);
        bg.strokeRoundedRect(24, 72, 364, 456, 10);
        bg.lineStyle(1.5, 0x22c55e, 0.75);
        bg.strokeRoundedRect(412, 72, 364, 456, 10);

        this.add.text(400, 26, 'Mesh2D: flipV (Bottom-Up WebGL vs. Top-Down 2D UVs)', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5);

        this.add.text(400, 50, 'Both meshes share identical vertices & UVs (v=0 at top, v=1 at bottom) — only flipV differs', {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#94a3b8'
        }).setOrigin(0.5);

        this.leftHeading = this.add.text(206, 98, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#fb7185'
        }).setOrigin(0.5);

        this.leftSub = this.add.text(206, 120, '', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#fda4af'
        }).setOrigin(0.5);

        this.rightHeading = this.add.text(594, 98, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(0.5);

        this.rightSub = this.add.text(594, 120, '', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#86efac'
        }).setOrigin(0.5);

        const makeQuadVerts = () => [
            -1, -1, 0, 0, //  Top-left vertex has v = 0
            -1, 1, 0, 1,  //  Bottom-left vertex has v = 1
            1, -1, 1, 0,  //  Top-right vertex has v = 0
            1, 1, 1, 1    //  Bottom-right vertex has v = 1
        ];
        const quadIndices = [
            1, 2, 3, 0,
            0, 1, 2, 0
        ];

        //  Left mesh starts with flipV = false (renders upside-down for top-down UV data)
        this.leftMesh = this.add.mesh2d(206, 326, 'grid', makeQuadVerts(), quadIndices, false)
            .buildOrderedIndices(2, true)
            .setScale(132)
            .setDepth(5);

        //  Right mesh starts with flipV = true (flips V to 1 - v so top-down UV data is upright)
        this.rightMesh = this.add.mesh2d(594, 326, 'grid', makeQuadVerts(), quadIndices, true)
            .buildOrderedIndices(2, true)
            .setScale(132)
            .setDepth(5);

        //  Draw explicit UV coordinate tags & V-direction arrows around both meshes
        this.overlayGfx = this.add.graphics().setDepth(10);
        this.cornerLabels = [];
        this.buildCornerAnnotations();

        this.useContra = false;
        this.refreshLabels();

        //  Click or Space swaps flipV on both meshes; T swaps texture between uv-grid and contra3
        this.input.on('pointerdown', () => this.toggleFlip());
        this.input.keyboard.addKey('SPACE').on('down', () => this.toggleFlip());
        this.input.keyboard.addKey('T').on('down', () => this.toggleTexture());

        this.add.text(400, 566, 'CLICK / SPACE: TOGGLE setFlipV()  |  T: SWITCH TEXTURE (UV GRID / CHARACTER ART)', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5);
    }

    buildCornerAnnotations ()
    {
        const style = {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#e2e8f0',
            backgroundColor: '#0f172a',
            padding: { x: 4, y: 2 }
        };

        const centers = [ 206, 594 ];
        centers.forEach(cx =>
        {
            const tl = this.add.text(cx - 134, 174, '', style).setOrigin(0, 0.5).setDepth(12);
            const tr = this.add.text(cx + 134, 174, '', style).setOrigin(1, 0.5).setDepth(12);
            const bl = this.add.text(cx - 134, 478, '', style).setOrigin(0, 0.5).setDepth(12);
            const br = this.add.text(cx + 134, 478, '', style).setOrigin(1, 0.5).setDepth(12);
            const note = this.add.text(cx, 506, '', {
                fontFamily: 'monospace',
                fontSize: '11.5px',
                fontStyle: 'bold',
                color: '#fde047'
            }).setOrigin(0.5).setDepth(12);

            this.cornerLabels.push({ cx, tl, tr, bl, br, note });
        });
    }

    toggleFlip ()
    {
        this.leftMesh.setFlipV(!this.leftMesh.flipV);
        this.rightMesh.setFlipV(!this.rightMesh.flipV);
        this.refreshLabels();
    }

    toggleTexture ()
    {
        this.useContra = !this.useContra;
        const key = this.useContra ? 'contra' : 'grid';
        const sx = this.useContra ? 138 : 132;
        const sy = this.useContra ? 114 : 132;

        this.leftMesh.setTexture(key).setScale(sx, sy);
        this.rightMesh.setTexture(key).setScale(sx, sy);
    }

    refreshLabels ()
    {
        const applyPanel = (mesh, heading, sub, ann) =>
        {
            const flipped = mesh.flipV;
            heading.setText(`flipV: ${flipped ? 'true' : 'false'}`);
            heading.setColor(flipped ? '#4ade80' : '#fb7185');
            sub.setText(flipped ? 'UPRIGHT — V flipped (1 - v) for 2D UVs' : 'UPSIDE-DOWN — raw WebGL bottom-up V');
            sub.setColor(flipped ? '#86efac' : '#fda4af');

            ann.tl.setText(flipped ? 'u:0 v:0 -> 1' : 'u:0 v:0 (raw)');
            ann.tr.setText(flipped ? 'u:1 v:0 -> 1' : 'u:1 v:0 (raw)');
            ann.bl.setText(flipped ? 'u:0 v:1 -> 0' : 'u:0 v:1 (raw)');
            ann.br.setText(flipped ? 'u:1 v:1 -> 0' : 'u:1 v:1 (raw)');
            ann.note.setText(flipped ? 'v=0 samples TOP of image (A01)' : 'v=0 samples BOTTOM of image (J02)');
            ann.note.setColor(flipped ? '#4ade80' : '#fb7185');
        };

        applyPanel(this.leftMesh, this.leftHeading, this.leftSub, this.cornerLabels[0]);
        applyPanel(this.rightMesh, this.rightHeading, this.rightSub, this.cornerLabels[1]);

        //  Draw crisp borders around the two meshes
        const g = this.overlayGfx;
        g.clear();
        [ this.leftMesh, this.rightMesh ].forEach(mesh =>
        {
            const col = mesh.flipV ? 0x22c55e : 0xf43f5e;
            g.lineStyle(2, col, 0.9);
            g.strokeRect(mesh.x - 132, mesh.y - 132, 264, 264);
        });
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
