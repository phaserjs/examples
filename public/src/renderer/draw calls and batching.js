//  How many draw calls does a frame cost? This counts them.
//
//  Each scene draws the same 240 tiles. The counter wraps the WebGL draw
//  functions, resets on the renderer's 'prerender' event and reads the total
//  on 'postrender'. It's a diagnostic only: it changes no WebGL state.
//
//  1  One atlas: every tile is a frame of one texture, so they share one batch.
//  2  Separate textures: 32 textures, more than most GPUs can bind at once.
//  3  Sprites and Shapes: the two use different shaders, so every switch ends a batch.
//  4  Blend modes: NORMAL and ADD alternate, and every change ends a batch.
//
//  Press S to sort the display list so like sits next to like, and watch the count drop.

const TILES = 240;
const COLUMNS = 20;
const TEXTURES = 32;

class Example extends Phaser.Scene
{
    create ()
    {
        this.makeTextures();
        this.countDrawCalls();

        this.mode = 1;
        this.sorted = false;
        this.tiles = [];

        const style = { fontFamily: 'Arial', fontSize: 16, color: '#ffffff' };

        this.add.text(400, 26, 'Draw calls and batching', { fontFamily: 'Arial Black', fontSize: 24, color: '#ffe066' }).setOrigin(0.5).setDepth(1);

        this.counter = this.add.text(400, 66, '', { fontFamily: 'Arial Black', fontSize: 20, color: '#ffffff' }).setOrigin(0.5).setDepth(1);
        this.info = this.add.text(400, 530, '', { ...style, color: '#a0a8c0' }).setOrigin(0.5).setDepth(1);

        this.add.text(400, 566, '1 One atlas   2 Separate textures   3 Sprites and Shapes   4 Blend modes   S Sort', { ...style, fontSize: 14, color: '#a0a8c0' }).setOrigin(0.5).setDepth(1);

        const keyboard = this.input.keyboard;

        keyboard.on('keydown-ONE', () => this.setMode(1));
        keyboard.on('keydown-TWO', () => this.setMode(2));
        keyboard.on('keydown-THREE', () => this.setMode(3));
        keyboard.on('keydown-FOUR', () => this.setMode(4));
        keyboard.on('keydown-S', () => this.toggleSort());

        //  Click anywhere for the next scene
        this.input.on('pointerup', () => this.setMode(this.mode % 4 + 1));

        this.build();
    }

    countDrawCalls ()
    {
        const renderer = this.renderer;
        const gl = renderer.gl;

        this.drawCalls = 0;
        this.lastDrawCalls = 0;
        this.shownDrawCalls = -1;

        for (const name of [ 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced' ])
        {
            const original = gl[name];

            if (original)
            {
                gl[name] = (...args) =>
                {
                    this.drawCalls++;

                    return original.apply(gl, args);
                };
            }
        }

        renderer.on('prerender', () => { this.drawCalls = 0; });
        renderer.on('postrender', () => { this.lastDrawCalls = this.drawCalls; });
    }

    makeTextures ()
    {
        //  The same 32 tiles twice: as frames of one 'atlas' texture, and as 32 textures of their own

        const atlas = this.textures.createCanvas('atlas', 32 * TEXTURES, 32);

        for (let i = 0; i < TEXTURES; i++)
        {
            const tile = this.textures.createCanvas(`tile${i}`, 32, 32);

            this.drawTile(tile.context, 0, i);
            this.drawTile(atlas.context, i * 32, i);

            tile.refresh();

            atlas.add(i, 0, i * 32, 0, 32, 32);
        }

        atlas.refresh();
    }

    drawTile (context, x, index)
    {
        const color = Phaser.Display.Color.HSVToRGB(index / TEXTURES, 0.6, 1);

        context.fillStyle = `rgb(${color.r}, ${color.g}, ${color.b})`;
        context.beginPath();
        context.roundRect(x + 3, 3, 26, 26, 6);
        context.fill();

        context.fillStyle = '#1a1e2e';
        context.font = 'bold 13px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(index, x + 16, 17);
    }

    //  Which group a tile belongs to: sorting puts each group together
    groupOf (index)
    {
        if (this.mode === 1)
        {
            return 0;
        }
        else if (this.mode === 2)
        {
            return index % TEXTURES;
        }

        return index % 2;
    }

    build ()
    {
        for (const tile of this.tiles)
        {
            tile.destroy();
        }

        this.tiles = [];

        const cells = [];

        for (let i = 0; i < TILES; i++)
        {
            cells.push({
                index: i,
                x: 58 + (i % COLUMNS) * 36,
                y: 112 + Math.floor(i / COLUMNS) * 34,
                group: this.groupOf(i)
            });
        }

        //  Sorting changes the order tiles are drawn in, never where they are
        if (this.sorted)
        {
            cells.sort((a, b) => a.group - b.group);
        }

        for (const cell of cells)
        {
            this.tiles.push(this.makeTile(cell));
        }

        const names = [ '', 'One atlas', 'Separate textures', 'Sprites and Shapes', 'Blend modes' ];

        this.info.setText(`${names[this.mode]}, ${this.sorted ? 'sorted' : 'not sorted'}. This GPU binds up to ${this.renderer.maxTextures} textures at once.`);
    }

    makeTile (cell)
    {
        const frame = cell.index % TEXTURES;

        if (this.mode === 2)
        {
            return this.add.image(cell.x, cell.y, `tile${frame}`);
        }

        if (this.mode === 3 && cell.group === 1)
        {
            const color = Phaser.Display.Color.HSVToRGB(frame / TEXTURES, 0.6, 1).color;

            return this.add.rectangle(cell.x, cell.y, 26, 26, color).setRounded(6);
        }

        const tile = this.add.image(cell.x, cell.y, 'atlas', frame);

        if (this.mode === 4 && cell.group === 1)
        {
            tile.setBlendMode(Phaser.BlendModes.ADD);
        }

        return tile;
    }

    setMode (mode)
    {
        this.mode = mode;

        this.build();
    }

    toggleSort ()
    {
        this.sorted = !this.sorted;

        this.build();
    }

    update ()
    {
        for (const tile of this.tiles)
        {
            tile.rotation += 0.01;
        }

        //  Text uploads a new texture each time it changes, so only change it when the count does
        if (this.lastDrawCalls !== this.shownDrawCalls)
        {
            this.shownDrawCalls = this.lastDrawCalls;

            this.counter.setText(`Draw calls this frame: ${this.lastDrawCalls}`);
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
