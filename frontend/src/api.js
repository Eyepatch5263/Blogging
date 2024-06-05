import axios from "axios";

const API = axios.create({
	baseURL: "http://localhost:8080/editor",
});

export const postImage = (data) =>
	API.post("/", data, {
		headers: {
			"Content-Type": "multipart/form-data",
		},
	});


	const API2 = axios.create({
		baseURL: "http://localhost:8080/editor/",
	});
	
	export const postImage2 = (data) =>
		API2.post("/", data, {
			headers: {
				"Content-Type": "multipart/form-data",
			},
		});
	