//  Shaders with the same name, but different source, should each draw their own shader.
//  None of these Shaders is given a name, so they are all named 'ShaderQuad'.
//  You should see a red, a green and a blue square. Before the fix, all three
//  were red, as they all drew with the shader program of the first one.

const makeSource = color => `
#pragma phaserTemplate(shaderName)
precision mediump float;
varying vec2 outTexCoord;

void main ()
{
    gl_FragColor = vec4(${color} * (0.4 + 0.6 * outTexCoord.y), 1.0);
}
`;

class Example extends Phaser.Scene
{
    create ()
    {
        const colors = [ 'vec3(1.0, 0.2, 0.2)', 'vec3(0.2, 1.0, 0.2)', 'vec3(0.2, 0.4, 1.0)' ];
        const labels = [ 'red', 'green', 'blue' ];

        colors.forEach((color, i) =>
        {
            const x = 200 + i * 200;

            this.add.shader({ fragmentSource: makeSource(color) }, x, 180, 160, 160);

            this.add.text(x, 280, labels[i], { fontSize: '20px' }).setOrigin(0.5, 0);
        });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 400,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
