<template>
    <VideoConverter
        :inputFormat="'mp4'"
        :outputFormat="'avi'"
        :title="'Convertidor de MP4 a AVI'"
        :conversions="[
            { value: 'mp4-to-avi', label: 'MP4 a AVI' }
        ]"
        :defaultConversion="'mp4-to-avi'"
        :apiEndpoint="'/api/converter-video'"
    />
</template>