#version 300 es
precision highp float;

// Attributes
in vec3 position;
in vec2 uv;

// Uniforms
// projection 3D to 2D
uniform mat4 world;
uniform mat4 view;
uniform mat4 projection;
// height displacement
uniform vec2 ground_size;
uniform float height_scalar;
uniform sampler2D heightmap;
// material
uniform vec2 texture_scale;

// Output
out vec3 model_position;
out vec3 model_normal;
out vec2 model_uv;

void main() {
    float height = texture(heightmap, uv).r * height_scalar;

    vec3 displaced_position = position;
    displaced_position.y += height;

    vec2 text = 1.0 / vec2(textureSize(heightmap, 0));

    float left_height = texture(heightmap, uv - vec2(text.x, 0.0)).r * height_scalar;
    float right_height = texture(heightmap, uv + vec2(text.x, 0.0)).r * height_scalar;
    float down_height = texture(heightmap, uv - vec2(0.0, text.y)).r * height_scalar;
    float up_height = texture(heightmap, uv + vec2(0.0, text.y)).r * height_scalar;

    float height_dx = (right_height - left_height) / (2.0 * text.x * ground_size.x);
    float height_dz = (up_height - down_height) / (2.0 * text.y * ground_size.y);
    
    // Get initial position of vertex (prior to height displacement)
    vec3 local_normal = normalize(vec3(-height_dx, 1.0, -height_dz));
    vec4 world_pos = world * vec4(displaced_position, 1.0);

    // Pass vertex position onto the fragment shader
    model_position = world_pos.xyz;
    // Pass vertex normal onto the fragment shader
    model_normal = normalize(transpose(inverse(mat3(world))) * local_normal);
    // Pass vertex texcoord onto the fragment shader
    model_uv = uv * texture_scale;

    // Transform and project vertex from 3D world-space to 2D screen-space
    gl_Position = projection * view * world_pos;
}
