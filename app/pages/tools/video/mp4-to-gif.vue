<template>
    <VideoConverter
        :inputFormat="'mp4'"
        :outputFormat="'gif'"
        :title="'Convertidor de MP4 a GIF'"
        :conversions="[
            { value: 'mp4-to-gif', label: 'MP4 a GIF' }
        ]"
        :defaultConversion="'mp4-to-gif'"
        :apiEndpoint="'/api/converter-video'"
    />
</template>