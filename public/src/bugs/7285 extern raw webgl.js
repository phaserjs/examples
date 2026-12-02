//  #7285: An Extern Game Object can draw with raw WebGL calls, as an external renderer,
//  such as the spine-webgl renderer of the Spine plugin, does. Phaser yields the WebGL
//  context to it, and takes the context back afterwards. Everything drawn after an Extern
//  should look the same as it does before one. There are two Externs here, each drawing
//  a ship in a box, and every Image, Sprite, Shape and Text after them should be visible.

const vertexShader = `
attribute vec2 aPosition;
attribute vec2 aTexCoord;
uniform mat4 uProjection;
varying vec2 vTexCoord;
void main ()
{
    vTexCoord = aTexCoord;
    gl_Position = uProjection * vec4(aPosition, 0.0, 1.0);
}`;

const fragmentShader = `
precision mediump float;
varying vec2 vTexCoord;
uniform sampler2D uTexture;
void main ()
{
    gl_FragColor = mix(vec4(0.2, 0.2, 0.3, 1.0), texture2D(uTexture, vTexCoord), texture2D(uTexture, vTexCoord).a);
}`;

//  A renderer of its own, which knows nothing about Phaser, and changes the
//  WebGL state as it likes: its own program, buffers, texture and blend mode.
class RawRenderer
{
    constructor (gl, image)
    {
        this.gl = gl;

        const compile = (type, source) =>
        {
            const shader = gl.createShader(type);

            gl.shaderSource(shader, source);
            gl.compileShader(shader);

            return shader;
        };

        const program = gl.createProgram();

        gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexShader));
        gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentShader));
        gl.linkProgram(program);

        this.program = program;
        this.aPosition = gl.getAttribLocation(program, 'aPosition');
        this.aTexCoord = gl.getAttribLocation(program, 'aTexCoord');
        this.uProjection = gl.getUniformLocation(program, 'uProjection');
        this.uTexture = gl.getUniformLocation(program, 'uTexture');

        //  Upload the texture without premultiplied alpha, then put the setting back.
        const premultiply = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL);

        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

        this.texture = gl.createTexture();

        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);

        this.vertexBuffer = gl.createBuffer();
        this.indexBuffer = gl.createBuffer();
    }

    draw (x, y, size, width, height)
    {
        const gl = this.gl;

        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

        gl.useProgram(this.program);
        gl.uniformMatrix4fv(this.uProjection, false, [ 2 / width, 0, 0, 0, 0, -2 / height, 0, 0, 0, 0, 1, 0, -1, 1, 0, 1 ]);
        gl.uniform1i(this.uTexture, 0);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.texture);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
            x, y, 0, 0,
            x + size, y, 1, 0,
            x + size, y + size, 1, 1,
            x, y + size, 0, 1
        ]), gl.DYNAMIC_DRAW);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([ 0, 1, 2, 2, 3, 0 ]), gl.DYNAMIC_DRAW);

        gl.enableVertexAttribArray(this.aPosition);
        gl.vertexAttribPointer(this.aPosition, 2, gl.FLOAT, false, 16, 0);
        gl.enableVertexAttribArray(this.aTexCoord);
        gl.vertexAttribPointer(this.aTexCoord, 2, gl.FLOAT, false, 16, 8);

        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);

        //  Tidy up after itself, as the Spine renderer does.
        gl.disableVertexAttribArray(this.aPosition);
        gl.disableVertexAttribArray(this.aTexCoord);
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.disable(gl.BLEND);
    }
}

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
    }

    create ()
    {
        const raw = new RawRenderer(this.sys.renderer.gl, this.textures.get('ship').getSourceImage());

        //  Drawn before the first Extern.
        this.add.image(100, 150, 'mushroom').setScale(3).setTint(0xff00ff);
        this.add.container(250, 150, [ this.add.image(0, 0, 'ship').setScale(2) ]);

        //  The render function of an Extern is called between Phaser yielding
        //  the WebGL context and taking it back.
        const extern = this.add.extern();

        extern.render = (renderer, drawingContext) =>
        {
            raw.draw(350, 100, 100, drawingContext.width, drawingContext.height);
        };

        //  Drawn after it.
        this.add.image(550, 150, 'mushroom').setScale(3).setTint(0xff00ff);
        this.add.rectangle(700, 150, 80, 80, 0x00ff00);
        this.add.container(100, 400, [ this.add.image(0, 0, 'ship').setScale(2) ]);
        this.add.sprite(250, 400, 'mushroom').setScale(3);
        this.add.text(330, 385, 'Text', { font: '24px Courier', fill: '#ffff00' });

        const extern2 = this.add.extern();

        extern2.render = (renderer, drawingContext) =>
        {
            raw.draw(450, 350, 100, drawingContext.width, drawingContext.height);
        };

        this.add.image(700, 400, 'mushroom').setScale(3);

        this.add.text(10, 10, 'Two Externs with raw WebGL, and Phaser objects before and after them', { font: '14px Courier', fill: '#ffffff' });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 500,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
