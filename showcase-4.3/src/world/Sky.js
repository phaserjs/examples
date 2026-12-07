//  The night sky behind the castle: stars, a drift of cloud between them, and the glow of the lava
//  along the horizon. It is a shader, not a picture, so it is as sharp as the screen at any size.
//
//  A World3D is see-through where it has nothing to draw, so the sky is a Shader Game Object the
//  size of the world, under it. Each pixel works out which way the world's camera looks through it,
//  and what is in the sky that way, so the sky turns with the camera as a real one would.

const fragment = `
#pragma phaserTemplate(shaderName)

#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
uniform vec2 uLens;
uniform float uPixel;
uniform float uTime;
uniform float uClouds;

varying vec2 outTexCoord;

float hash (vec3 p)
{
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);

    return fract((p.x + p.y) * p.z);
}

float noise (vec3 p)
{
    vec3 i = floor(p);
    vec3 f = fract(p);

    f = f * f * (3.0 - 2.0 * f);

    return mix(
        mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
        mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
        f.z);
}

float cloud (vec3 p)
{
    float total = 0.0;
    float size = 0.5;

    for (int i = 0; i < 4; i++)
    {
        total += size * noise(p);
        p = p * 2.03 + 7.1;
        size *= 0.5;
    }

    return total;
}

//  The sky is cut into cells, and a cell in every few has a star somewhere in it. A star is never
//  smaller than a pixel, or it would flicker as the camera moves.
vec3 stars (vec3 dir, float scale, float amount, float size)
{
    vec3 p = dir * scale;
    vec3 cell = floor(p);
    vec3 where = fract(p) - 0.5;

    float seed = hash(cell);
    vec3 offset = (vec3(hash(cell + 11.0), hash(cell + 23.0), hash(cell + 37.0)) - 0.5) * 0.5;
    float radius = max(size * (0.5 + hash(cell + 51.0)), uPixel * scale * 1.1);
    float lit = smoothstep(radius, radius * 0.2, length(where - offset)) * step(seed, amount);

    float twinkle = 0.8 + 0.2 * sin(uTime * (0.6 + seed * 30.0) + seed * 90.0);
    vec3 tint = mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.86, 0.68), hash(cell + 71.0));

    return tint * lit * twinkle * (0.35 + 0.65 * hash(cell + 5.0));
}

void main ()
{
    vec2 at = outTexCoord * 2.0 - 1.0;
    vec3 dir = normalize(uForward + uRight * at.x * uLens.x + uUp * at.y * uLens.y);

    float up = clamp(dir.y, 0.0, 1.0);

    //  The color of the world's fog at the horizon, so the far lava runs into it, and night above.
    vec3 horizon = vec3(0.165, 0.055, 0.110);
    vec3 low = vec3(0.075, 0.032, 0.135);
    vec3 high = vec3(0.012, 0.010, 0.045);

    vec3 color = mix(horizon, low, smoothstep(0.0, 0.2, up));

    color = mix(color, high, smoothstep(0.12, 0.75, up));
    color += vec3(0.34, 0.10, 0.04) * pow(1.0 - up, 12.0) * 0.5;

    float clear = smoothstep(0.02, 0.3, up);

    if (uClouds > 0.0)
    {
        float drift = cloud(dir * 2.2 + vec3(0.0, 0.0, uTime * 0.004));
        vec3 dye = mix(vec3(0.22, 0.05, 0.32), vec3(0.03, 0.17, 0.27), cloud(dir * 1.3 + 4.0));

        color += dye * smoothstep(0.42, 0.8, drift) * 0.6 * clear * uClouds;
    }

    color += (stars(dir, 46.0, 0.5, 0.09) + stars(dir, 118.0, 0.14, 0.05) * 0.75) * clear;

    gl_FragColor = vec4(color, 1.0);
}
`;

//  Adds the sky of a World3D to a scene. Call it before the world is added, so that it is under it.
//  `sky.clouds` is how strong the drift of cloud is, from 0 to 1: 0 leaves it out, for a slow device.
export const addSky = (scene, width, height) =>
{
    const sky = { world: null, time: 0, clouds: 1 };

    const right = [ 1, 0, 0 ];
    const up = [ 0, 1, 0 ];
    const forward = [ 0, 0, -1 ];
    const lens = [ 1, 1 ];

    sky.shader = scene.add.shader({
        name: 'CastleSky',
        fragmentSource: fragment,
        setupUniforms: setUniform =>
        {
            const camera = sky.world && sky.world.camera;

            if (camera)
            {
                //  The world works these out when it is drawn, which is after the sky is.
                camera.update();

                const tan = Math.tan(camera.fov * Math.PI / 360);

                right[0] = camera.right.x;
                right[1] = camera.right.y;
                right[2] = camera.right.z;
                up[0] = camera.up.x;
                up[1] = camera.up.y;
                up[2] = camera.up.z;
                forward[0] = camera.forward.x;
                forward[1] = camera.forward.y;
                forward[2] = camera.forward.z;
                lens[0] = tan * width / height;
                lens[1] = tan;
            }

            setUniform('uRight', right);
            setUniform('uUp', up);
            setUniform('uForward', forward);
            setUniform('uLens', lens);
            setUniform('uPixel', 2 * lens[1] / height);
            setUniform('uTime', sky.time);
            setUniform('uClouds', sky.clouds);
        }
    }, width / 2, height / 2, width, height);

    return sky;
};
