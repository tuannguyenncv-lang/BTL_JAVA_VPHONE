.PHONY: build-api dev-api dev-client build-client build seed clean

build-api:
	rm -rf api/out && mkdir -p api/out
	javac -encoding UTF-8 -cp "api/lib/*" -d api/out $$(find api/src -name "*.java")

dev-api: build-api
	java -Djava.awt.headless=true -cp "api/out:api/lib/*" com.vphone.server.VPhoneServer

dev-client:
	cd client && npm run dev

build-client:
	cd client && npm run build

build: build-api build-client

seed:
	python3 api/resources/seed-production.py

clean:
	rm -rf api/out client/dist

