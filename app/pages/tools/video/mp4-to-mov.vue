<template>
    <VideoConverter
        :inputFormat="'mp4'"
        :outputFormat="'mov'"
        :title="'Convertidor de MP4 a MOV'"
        :conversions="[
            { value: 'mp4-to-mov', label: 'MP4 a MOV' }
        ]"
        :defaultConversion="'mp4-to-mov'"
        :apiEndpoint="'/api/converter-video'"
        :acceptType="'video/*'"
    />
</template>