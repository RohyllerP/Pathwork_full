<template>
    <VideoConverter
        :inputFormat="'gif'"
        :outputFormat="'mp4'"
        :title="'Convertidor de GIF a MP4'"
        :conversions="[
            { value: 'gif-to-mp4', label: 'GIF a MP4' }
        ]"
        :defaultConversion="'gif-to-mp4'"
        :apiEndpoint="'/api/converter-video'"
        :acceptType="'image/gif,video/*'"
    />
</template>