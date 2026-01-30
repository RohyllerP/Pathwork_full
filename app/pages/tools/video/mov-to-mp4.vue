<template>
    <VideoConverter
        :inputFormat="'mov'"
        :outputFormat="'mp4'"
        :title="'Convertidor de MOV a MP4'"
        :conversions="[
            { value: 'mov-to-mp4', label: 'MOV a MP4' }
        ]"
        :defaultConversion="'mov-to-mp4'"
        :apiEndpoint="'/api/converter-video'"
        :acceptType="'video/*'"
    />
</template>