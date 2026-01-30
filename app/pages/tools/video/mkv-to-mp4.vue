<template>
    <VideoConverter
        :inputFormat="'mkv'"
        :outputFormat="'mp4'"
        :title="'Convertidor de MKV a MP4'"
        :conversions="[
            { value: 'mkv-to-mp4', label: 'MKV a MP4' }
        ]"
        :defaultConversion="'mkv-to-mp4'"
        :apiEndpoint="'/api/converter-video'"
        :acceptType="'video/*'"
    />
</template>