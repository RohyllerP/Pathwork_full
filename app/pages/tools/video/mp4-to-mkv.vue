<template>
    <VideoConverter
        :inputFormat="'mp4'"
        :outputFormat="'mkv'"
        :title="'Convertidor de MP4 a MKV'"
        :conversions="[
            { value: 'mp4-to-mkv', label: 'MP4 a MKV' }
        ]"
        :defaultConversion="'mp4-to-mkv'"
        :apiEndpoint="'/api/converter-video'"
        :acceptType="'video/*'"
    />
</template>