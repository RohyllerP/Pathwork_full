<template>
    <VideoConverter
        :inputFormat="'avi'"
        :outputFormat="'mp4'"
        :title="'Convertidor de AVI a MP4'"
        :conversions="[
            { value: 'avi-to-mp4', label: 'AVI a MP4' }
        ]"
        :defaultConversion="'avi-to-mp4'"
        :apiEndpoint="'/api/converter-video'"
    />
</template>