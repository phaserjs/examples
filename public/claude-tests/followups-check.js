//  Phaser 4.3 PR checks for the follow-up batch:
//  #7381 DynamicTexture WebGL texture leak, #7399 Shader VAO and vertex buffer leak,
//  and DynamicBitmapText lineSpacing now matching BitmapText (WebGL or Canvas, via ?canvas=1).

const useCanvas = window.location.search.indexOf('canvas=1') !== -1;

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.bitmapFont('atari', 'assets/fonts/bitmap/atari-classic.png', 'assets/fonts/bitmap/atari-classic.xml');
    }

    create ()
    {
        const renderer = this.game.renderer;
        const results = {};

        if (!useCanvas)
        {
            //  #7381: each DynamicTexture used to leak the WebGL texture created for it by its TextureSource
            const texturesBefore = renderer.glTextureWrappers.length;

            for (let i = 0; i < 20; i++)
            {
                this.textures.addDynamicTexture('dt' + i, 64, 64);
                this.textures.remove('dt' + i);
            }

            results.textureWrappersLeakedBy20DynamicTextures = renderer.glTextureWrappers.length - texturesBefore;

            //  #7399: each Shader used to leak its VAOs and vertex buffer.
            //  Create them now, let them render, and destroy them in update.
            this.vaosBefore = renderer.glVAOWrappers.length;
            this.buffersBefore = renderer.glBufferWrappers.length;
            this.shaders = [];

            for (let i = 0; i < 10; i++)
            {
                this.shaders.push(this.add.shader({ name: 'LeakTest' + i }, 600 + i * 10, 500, 32, 32));
            }
        }

        //  DynamicBitmapText should now space its lines like BitmapText
        this.add.bitmapText(40, 200, 'atari', 'AB\nCD\nEF', 16).setLineSpacing(20);
        this.add.dynamicBitmapText(440, 200, 'atari', 'AB\nCD\nEF', 16).setLineSpacing(20);

        this.add.text(40, 160, 'BitmapText', { fontSize: '16px' });
        this.add.text(440, 160, 'DynamicBitmapText', { fontSize: '16px' });

        window.followupResults = results;
        this.frames = 0;
    }

    update ()
    {
        this.frames++;

        if (this.frames === 3 && this.shaders)
        {
            const renderer = this.game.renderer;

            this.shaders.forEach(function (shader) { shader.destroy(); });
            this.shaders = null;

            window.followupResults.vaosLeakedBy10Shaders = renderer.glVAOWrappers.length - this.vaosBefore;
            window.followupResults.buffersLeakedBy10Shaders = renderer.glBufferWrappers.length - this.buffersBefore;
        }

        if (this.frames === 5)
        {
            const done = function (image)
            {
                const canvas = document.createElement('canvas');
                canvas.width = image.width;
                canvas.height = image.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(image, 0, 0);

                const a = ctx.getImageData(40, 200, 200, 160).data;
                const b = ctx.getImageData(440, 200, 200, 160).data;
                let different = 0;

                for (let i = 0; i < a.length; i += 4)
                {
                    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2])
                    {
                        different++;
                    }
                }

                window.followupResults.bitmapTextVsDynamicDifferentPixels = different;
                window.followupResults.renderer = useCanvas ? 'CANVAS' : 'WEBGL';
            };

            this.game.renderer.snapshot(done);
        }
    }
}

const config = {
    type: useCanvas ? Phaser.CANVAS : Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
